import rateLimit from '@fastify/rate-limit';
import { AppError } from '@consensus/shared';
import type { FastifyInstance, FastifyRequest, HTTPMethods, RouteOptions } from 'fastify';
import fp from 'fastify-plugin';
import type { Redis } from 'ioredis';

export type Limit = { max: number; timeWindow: number };
export type RouteRule = Limit & { methods: HTTPMethods[]; url: string };
export type RateLimitConfig = {
  /** Applies to every route without a stricter rule. */
  global: Limit;
  /** Stricter limits for writes, matched on method + full route url (with /v1). */
  routes: RouteRule[];
  /** Routes whose url starts with one of these are never limited. */
  exempt: string[];
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/**
 * One place for every request limit. Counted per key (`user:<id>`, else `ip:<ip>`) and per route.
 * These guard against floods only; product rules (3 debates/day, 24 h mind-change cooldown) live in services.
 */
export const RATE_LIMITS: RateLimitConfig = {
  // Generous: anonymous reads are keyed by IP, and a demo room shares one Wi-Fi NAT IP.
  global: { max: 300, timeWindow: MINUTE },
  routes: [
    { methods: ['POST'], url: '/v1/debates/:id/stance', max: 10, timeWindow: MINUTE },
    { methods: ['POST'], url: '/v1/debates/:id/mind-change', max: 5, timeWindow: MINUTE },
    { methods: ['PUT', 'DELETE'], url: '/v1/arguments/:id/reactions/helpful', max: 30, timeWindow: MINUTE },
    { methods: ['POST'], url: '/v1/debates', max: 5, timeWindow: MINUTE },
    { methods: ['PATCH'], url: '/v1/debates/:id', max: 10, timeWindow: MINUTE },
    { methods: ['POST'], url: '/v1/debates/:id/arguments', max: 6, timeWindow: MINUTE },
    { methods: ['POST'], url: '/v1/arguments/:id/replies', max: 10, timeWindow: MINUTE },
    { methods: ['POST'], url: '/v1/uploads', max: 10, timeWindow: MINUTE },
    { methods: ['POST'], url: '/v1/reports', max: 10, timeWindow: MINUTE },
    { methods: ['PUT', 'DELETE'], url: '/v1/blocks/:userId', max: 20, timeWindow: MINUTE },
    { methods: ['PATCH'], url: '/v1/me', max: 10, timeWindow: MINUTE },
    { methods: ['GET'], url: '/v1/me/export', max: 3, timeWindow: HOUR },
    { methods: ['DELETE'], url: '/v1/me', max: 3, timeWindow: HOUR },
  ],
  // Render's health check and the pinger must never be limited.
  exempt: ['/v1/health'],
};

/** Redis must answer within this or the request goes through unlimited. */
const REDIS_TIMEOUT_MS = 300;
/** How long boot waits for the limiter's Redis connection before carrying on (fail open). */
const CONNECT_WAIT_MS = 1000;

export type RateLimitOptions = {
  /** Signed-in user id, or null. Integration: `(req) => req.user?.id ?? null`. */
  getUserKey: (req: FastifyRequest) => string | null;
  limits?: RateLimitConfig;
  /** Redis key prefix. Tests pass a unique one per app so counters never leak between runs. */
  nameSpace?: string;
};

export function rateLimitKey(req: FastifyRequest, getUserKey: RateLimitOptions['getUserKey']): string {
  const userId = getUserKey(req);
  return userId ? `user:${userId}` : `ip:${req.ip}`;
}

function routeConfig(route: RouteOptions, limits: RateLimitConfig): Limit | false | undefined {
  if (limits.exempt.some((prefix) => route.url === prefix || route.url.startsWith(`${prefix}/`))) return false;
  const methods = Array.isArray(route.method) ? route.method : [route.method];
  const rule = limits.routes.find((r) => r.url === route.url && methods.some((m) => r.methods.includes(m)));
  return rule ? { max: rule.max, timeWindow: rule.timeWindow } : undefined;
}

function waitForConnect(client: Redis): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      client.off('ready', done);
      client.off('error', done);
      resolve();
    };
    const timer = setTimeout(done, CONNECT_WAIT_MS);
    client.once('ready', done);
    client.once('error', done);
  });
}

/**
 * Redis-backed rate limit (@fastify/rate-limit). Needs `app.redis` (redis plugin) registered first.
 * Fails open: if Redis is down or slow, requests pass and a warning is logged.
 * Over the limit → 429 `{ code: 'RATE_LIMITED', message }` with a `Retry-After` header.
 */
export const rateLimitPlugin = fp(async (app: FastifyInstance, opts: RateLimitOptions) => {
  const limits = opts.limits ?? RATE_LIMITS;

  // Own connection: no offline queue + short timeout, so an outage fails fast instead of
  // queueing commands forever (the shared client uses maxRetriesPerRequest: null for BullMQ).
  const client = app.redis.duplicate({
    lazyConnect: false,
    enableOfflineQueue: false,
    commandTimeout: REDIS_TIMEOUT_MS,
    maxRetriesPerRequest: 0,
  });
  let warned = false;
  client.on('error', (err) => {
    if (!warned) app.log.warn({ err }, 'rate limit redis unavailable, failing open');
    warned = true;
  });
  client.on('ready', () => {
    warned = false;
  });
  app.addHook('onClose', async () => {
    client.disconnect();
  });
  await waitForConnect(client);

  // Runs before @fastify/rate-limit's own onRoute hook (registered below), so it sees the config.
  // A route that sets `config.rateLimit` itself keeps its own value.
  app.addHook('onRoute', (route) => {
    if (route.config && 'rateLimit' in route.config) return;
    const config = routeConfig(route, limits);
    if (config === undefined) return;
    route.config = { ...route.config, rateLimit: config };
  });

  await app.register(rateLimit, {
    global: true,
    max: limits.global.max,
    timeWindow: limits.global.timeWindow,
    redis: client,
    nameSpace: opts.nameSpace ?? 'rl:',
    skipOnError: true,
    // preHandler: runs after any auth hook, so req.user is set when we build the key.
    hook: 'preHandler',
    keyGenerator: (req) => rateLimitKey(req, opts.getUserKey),
    errorResponseBuilder: (_req, ctx) =>
      new AppError('RATE_LIMITED', `Too many requests, try again in ${ctx.after}`),
  });
});
