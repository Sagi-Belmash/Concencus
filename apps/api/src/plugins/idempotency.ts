import { createHash } from 'node:crypto';
import { IDEMPOTENCY_HEADER, IDEMPOTENCY_TTL_S } from '@consensus/shared';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import type { Redis } from 'ioredis';

declare module 'fastify' {
  interface FastifyContextConfig {
    /** Opt in to Idempotency-Key replay (vote, mind change). */
    idempotent?: boolean;
  }
  interface FastifyRequest {
    /** Redis key this request claimed; set only while the plugin owns it. */
    idempotencyKey?: string;
  }
}

export type IdempotencyOptions = {
  /** Scope keys per user. null (anonymous) → the plugin does nothing; the route decides (usually 401). */
  getUserKey: (req: FastifyRequest) => string | null;
  /** How long a claim lives while the handler runs (crash safety). */
  inFlightTtlS?: number;
  /** Max wait for one Redis command before failing open. */
  redisTimeoutMs?: number;
  /** Max wait for the (re)connect handshake; longer than a command so a cold start isn't a miss. */
  connectTimeoutMs?: number;
};

/** Same limit votes.ts enforces; longer/missing keys are left to the route to reject. */
const MAX_KEY_LENGTH = 200;
const DEFAULT_IN_FLIGHT_TTL_S = 30;
const DEFAULT_REDIS_TIMEOUT_MS = 500;
const DEFAULT_CONNECT_TIMEOUT_MS = 3000;
export const REPLAYED_HEADER = 'Idempotent-Replayed';

type Pending = { state: 'pending'; fp: string };
type Done = { state: 'done'; fp: string; status: number; contentType: string; body: string };
type Entry = Pending | Done;

class RedisUnavailable extends Error {}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new RedisUnavailable('redis timeout')), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(t);
        reject(e instanceof Error ? e : new Error(String(e)));
      },
    );
  });
}

/** The shared client queues commands forever while offline; only talk to it when it is (about to be) up. */
async function ensureReady(redis: Redis, ms: number): Promise<void> {
  if (redis.status === 'ready') return;
  if (redis.status === 'wait') void redis.connect().catch(() => undefined);
  if (redis.status !== 'wait' && redis.status !== 'connecting' && redis.status !== 'connect') {
    throw new RedisUnavailable(`redis ${redis.status}`);
  }
  let cleanup = () => undefined as void;
  try {
    await withTimeout(
      new Promise<void>((resolve, reject) => {
        const onReady = () => resolve();
        const onError = (e: Error) => reject(new RedisUnavailable(e.message));
        redis.once('ready', onReady);
        redis.once('error', onError);
        cleanup = () => {
          redis.off('ready', onReady);
          redis.off('error', onError);
        };
      }),
      ms,
    );
  } finally {
    cleanup();
  }
}

function fingerprint(req: FastifyRequest): string {
  return createHash('sha256')
    .update(JSON.stringify({ params: req.params ?? null, body: req.body ?? null }))
    .digest('hex');
}

function sendError(reply: FastifyReply, status: number, message: string) {
  return reply.status(status).send({ code: 'VALIDATION', message });
}

/**
 * Idempotency-Key replay for routes with `config: { idempotent: true }` (§6).
 * - First request claims `idem:{user}:{METHOD}:{route}:{key}` (SET NX, short TTL), runs, stores 2xx for 24 h.
 * - Repeat after success → stored status + body, header `Idempotent-Replayed: true`, handler not run.
 * - Repeat while running → 409. Same key, different params/body → 422.
 * - Non-2xx responses are not cached: the claim is released so the client may retry.
 * - Redis unreachable → fail open (handler runs, warning logged).
 */
export const idempotencyPlugin = fp(async (app: FastifyInstance, opts: IdempotencyOptions) => {
  const inFlightTtl = opts.inFlightTtlS ?? DEFAULT_IN_FLIGHT_TTL_S;
  const timeoutMs = opts.redisTimeoutMs ?? DEFAULT_REDIS_TIMEOUT_MS;
  const connectMs = opts.connectTimeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS;
  const redis = () => app.redis;
  const call = async <T>(fn: (r: Redis) => Promise<T>): Promise<T> => {
    await ensureReady(redis(), connectMs);
    return withTimeout(fn(redis()), timeoutMs);
  };

  // Connect at startup so the first keyed request after boot is protected, not failed open.
  app.addHook('onReady', async () => {
    try {
      await ensureReady(redis(), connectMs);
    } catch (err) {
      app.log.warn({ err }, 'idempotency: redis not reachable at startup, failing open until it is');
    }
  });

  app.addHook('preHandler', async (req, reply) => {
    if (!req.routeOptions.config.idempotent) return;
    const key = req.headers[IDEMPOTENCY_HEADER.toLowerCase()];
    if (typeof key !== 'string' || key.length === 0 || key.length > MAX_KEY_LENGTH) return;

    // Anonymous: never share a cache bucket (e.g. by IP); the route rejects the request itself.
    const scope = opts.getUserKey(req);
    if (scope === null) return;
    const redisKey = `idem:${scope}:${req.method}:${req.routeOptions.url ?? req.url}:${key}`;
    const fp = fingerprint(req);
    const pending: Pending = { state: 'pending', fp };

    let existing: string | null;
    try {
      const claimed = await call((r) => r.set(redisKey, JSON.stringify(pending), 'EX', inFlightTtl, 'NX'));
      if (claimed === 'OK') {
        req.idempotencyKey = redisKey;
        return;
      }
      existing = await call((r) => r.get(redisKey));
    } catch (err) {
      req.log.warn({ err }, 'idempotency: redis unavailable, failing open');
      return;
    }
    // Claim expired between SET and GET: just run the handler unprotected rather than loop.
    if (existing === null) return;

    const entry = JSON.parse(existing) as Entry;
    if (entry.fp !== fp) {
      return sendError(reply, 422, `${IDEMPOTENCY_HEADER} reused with a different request`);
    }
    if (entry.state === 'pending') {
      return sendError(reply, 409, 'Request already in progress');
    }
    return reply
      .status(entry.status)
      .header('content-type', entry.contentType)
      .header(REPLAYED_HEADER, 'true')
      .send(entry.body);
  });

  app.addHook('onSend', async (req, reply, payload) => {
    const redisKey = req.idempotencyKey;
    if (!redisKey) return payload;
    req.idempotencyKey = undefined;
    const ok = reply.statusCode >= 200 && reply.statusCode < 300;
    try {
      if (ok && typeof payload === 'string') {
        const done: Done = {
          state: 'done',
          fp: fingerprint(req),
          status: reply.statusCode,
          contentType: String(reply.getHeader('content-type') ?? 'application/json; charset=utf-8'),
          body: payload,
        };
        await call((r) => r.set(redisKey, JSON.stringify(done), 'EX', IDEMPOTENCY_TTL_S));
      } else {
        await call((r) => r.del(redisKey));
      }
    } catch (err) {
      req.log.warn({ err }, 'idempotency: could not store result');
    }
    return payload;
  });

  // Handler threw before onSend could run cleanup (e.g. aborted connection): release the claim.
  app.addHook('onResponse', async (req) => {
    const redisKey = req.idempotencyKey;
    if (!redisKey) return;
    req.idempotencyKey = undefined;
    await call((r) => r.del(redisKey)).catch(() => undefined);
  });
});
