import { randomUUID } from 'node:crypto';
import { IDEMPOTENCY_TTL_S } from '@consensus/shared';
import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';
import Fastify, { type FastifyRequest } from 'fastify';
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorsPlugin } from '../src/plugins/errors';
import { idempotencyPlugin, REPLAYED_HEADER } from '../src/plugins/idempotency';
import { redisPlugin } from '../src/plugins/redis';
import { CONTAINER_START_TIMEOUT_MS } from './testDb';

/** Unused port: nothing listens, so Redis is "down". */
const DEAD_REDIS_URL = 'redis://127.0.0.1:1';
/** Handler delay long enough for a duplicate to arrive while the first is in flight. */
const SLOW_MS = 300;

const userKey = (req: FastifyRequest) => {
  const h = req.headers['x-user'];
  return typeof h === 'string' ? h : null;
};

/** Minimal app: Zod serializer + a counter route that is only correct if it runs once per key. */
async function buildTestApp(redisUrl: string) {
  const app = Fastify().withTypeProvider<ZodTypeProvider>();
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  await app.register(errorsPlugin);
  await app.register(redisPlugin, { url: redisUrl });
  await app.register(idempotencyPlugin, { getUserKey: userKey, redisTimeoutMs: 300 });

  const state = { runs: 0 };
  app.post(
    '/things/:id',
    {
      config: { idempotent: true },
      schema: {
        params: z.object({ id: z.string() }),
        body: z.object({ n: z.number(), fail: z.boolean().optional(), slow: z.boolean().optional() }),
        // `secret` is stripped by the Zod serializer: replay must return the serialized body.
        response: { 201: z.object({ id: z.string(), n: z.number(), run: z.number(), at: z.string() }) },
      },
    },
    async (req, reply) => {
      state.runs += 1;
      if (req.body.slow) await new Promise((r) => setTimeout(r, SLOW_MS));
      if (req.body.fail) return reply.status(409).send({ code: 'ALREADY_VOTED', message: 'nope' });
      return reply.status(201).send({
        id: req.params.id,
        n: req.body.n,
        run: state.runs,
        at: new Date().toISOString(),
        secret: 'x',
      } as { id: string; n: number; run: number; at: string });
    },
  );
  app.post('/plain', async () => {
    state.runs += 1;
    return { run: state.runs };
  });
  return { app, state };
}

let redis: StartedRedisContainer;
let t: Awaited<ReturnType<typeof buildTestApp>>;

beforeAll(async () => {
  redis = await new RedisContainer('redis:7-alpine').start();
  t = await buildTestApp(redis.getConnectionUrl());
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  await t?.app.close();
  await redis?.stop();
});

const post = (opts: { key?: string; user?: string; n?: number; id?: string; fail?: boolean; slow?: boolean }) =>
  t.app.inject({
    method: 'POST',
    url: `/things/${opts.id ?? 'x'}`,
    headers: {
      ...(opts.key ? { 'idempotency-key': opts.key } : {}),
      ...(opts.user ? { 'x-user': opts.user } : {}),
    },
    payload: { n: opts.n ?? 1, fail: opts.fail, slow: opts.slow },
  });

describe('idempotency plugin', () => {
  it('replays the stored status + serialized body without running the handler again', async () => {
    const key = randomUUID();
    const first = await post({ key, user: 'u1' });
    expect(first.statusCode).toBe(201);
    expect(first.json()).not.toHaveProperty('secret');
    expect(first.headers[REPLAYED_HEADER.toLowerCase()]).toBeUndefined();
    const runs = t.state.runs;

    const again = await post({ key, user: 'u1' });
    expect(again.statusCode).toBe(201);
    expect(again.body).toBe(first.body);
    expect(again.headers['content-type']).toBe(first.headers['content-type']);
    expect(again.headers[REPLAYED_HEADER.toLowerCase()]).toBe('true');
    expect(t.state.runs).toBe(runs);
  });

  it('stores the result for 24 h under idem:{user}:{method}:{route}:{key}', async () => {
    const key = randomUUID();
    await post({ key, user: 'u-ttl' });
    const ttl = await t.app.redis.ttl(`idem:u-ttl:POST:/things/:id:${key}`);
    expect(ttl).toBeGreaterThan(IDEMPOTENCY_TTL_S - 10);
    expect(ttl).toBeLessThanOrEqual(IDEMPOTENCY_TTL_S);
  });

  it('same key with a different body or params → 422 VALIDATION', async () => {
    const key = randomUUID();
    await post({ key, user: 'u2', n: 1 });
    const body = await post({ key, user: 'u2', n: 2 });
    expect(body.statusCode).toBe(422);
    expect(body.json()).toMatchObject({ code: 'VALIDATION' });
    const params = await post({ key, user: 'u2', n: 1, id: 'other' });
    expect(params.statusCode).toBe(422);
  });

  it('concurrent duplicate → handler runs once; the other gets 409 while in flight', async () => {
    const key = randomUUID();
    const runs = t.state.runs;
    const [a, b] = await Promise.all([post({ key, user: 'u3', slow: true }), post({ key, user: 'u3', slow: true })]);
    expect([a.statusCode, b.statusCode].sort()).toEqual([201, 409]);
    const conflict = a.statusCode === 409 ? a : b;
    expect(conflict.json()).toEqual({ code: 'VALIDATION', message: 'Request already in progress' });
    expect(t.state.runs).toBe(runs + 1);
  });

  it('keys are scoped per user; anonymous requests are never cached (no IP fallback)', async () => {
    const key = randomUUID();
    const runs = t.state.runs;
    const u1 = await post({ key, user: 'scope-1' });
    const u2 = await post({ key, user: 'scope-2' });
    const anon1 = await post({ key });
    const anon2 = await post({ key });
    for (const r of [u1, u2, anon1, anon2]) {
      expect(r.statusCode).toBe(201);
      expect(r.headers[REPLAYED_HEADER.toLowerCase()]).toBeUndefined();
    }
    expect(t.state.runs).toBe(runs + 4);
    expect(await t.app.redis.exists(`idem:ip:127.0.0.1:POST:/things/:id:${key}`)).toBe(0);
  });

  it('does not cache errors: the claim is released and a retry runs the handler', async () => {
    const key = randomUUID();
    const runs = t.state.runs;
    const fail = await post({ key, user: 'u4', fail: true });
    expect(fail.statusCode).toBe(409);
    expect(await t.app.redis.exists(`idem:u4:POST:/things/:id:${key}`)).toBe(0);
    const retry = await post({ key, user: 'u4', fail: true });
    expect(retry.statusCode).toBe(409);
    expect(t.state.runs).toBe(runs + 2);
  });

  it('ignores routes without config.idempotent and requests without a key', async () => {
    const runs = t.state.runs;
    const key = randomUUID();
    await t.app.inject({ method: 'POST', url: '/plain', headers: { 'idempotency-key': key } });
    await t.app.inject({ method: 'POST', url: '/plain', headers: { 'idempotency-key': key } });
    await post({ user: 'u5' });
    await post({ user: 'u5' });
    expect(t.state.runs).toBe(runs + 4);
  });
});

describe('idempotency plugin with Redis down', () => {
  it('fails open: the handler runs every time', async () => {
    const dead = await buildTestApp(DEAD_REDIS_URL);
    try {
      const key = randomUUID();
      const a = await dead.app.inject({ method: 'POST', url: '/things/x', headers: { 'idempotency-key': key }, payload: { n: 1 } });
      const b = await dead.app.inject({ method: 'POST', url: '/things/x', headers: { 'idempotency-key': key }, payload: { n: 1 } });
      expect(a.statusCode).toBe(201);
      expect(b.statusCode).toBe(201);
      expect(dead.state.runs).toBe(2);
    } finally {
      await dead.app.close();
    }
  });
});
