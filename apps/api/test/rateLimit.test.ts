import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';
import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { errorsPlugin } from '../src/plugins/errors';
import { rateLimitPlugin, type RateLimitConfig } from '../src/plugins/rateLimit';
import { redisPlugin } from '../src/plugins/redis';
import { CONTAINER_START_TIMEOUT_MS } from './testDb';

const limits: RateLimitConfig = {
  global: { max: 3, timeWindow: 60_000 },
  routes: [{ methods: ['POST'], url: '/v1/debates/:id/stance', max: 1, timeWindow: 60_000 }],
  exempt: ['/v1/health'],
};

async function build(redisUrl: string, nameSpace?: string): Promise<FastifyInstance> {
  const app = Fastify({ trustProxy: true });
  await app.register(errorsPlugin);
  await app.register(redisPlugin, { url: redisUrl });
  await app.register(rateLimitPlugin, {
    limits,
    nameSpace,
    getUserKey: (req) => (typeof req.headers['x-user-id'] === 'string' ? req.headers['x-user-id'] : null),
  });
  await app.register(
    async (v1) => {
      v1.get('/health', async () => ({ ok: true }));
      v1.get('/health/ready', async () => ({ ok: true }));
      v1.get('/feed', async () => ({ items: [] }));
      v1.post('/debates/:id/stance', async () => ({ ok: true }));
    },
    { prefix: '/v1' },
  );
  return app;
}

const ip = (addr: string) => ({ 'x-forwarded-for': addr });

describe('rate limit (redis up)', () => {
  let container: StartedRedisContainer;
  let app: FastifyInstance;

  beforeAll(async () => {
    container = await new RedisContainer('redis:7-alpine').start();
    app = await build(container.getConnectionUrl());
  }, CONTAINER_START_TIMEOUT_MS);
  afterAll(async () => {
    await app?.close();
    await container?.stop();
  });

  it('returns 429 RATE_LIMITED with Retry-After once the global limit is exceeded', async () => {
    const get = () => app.inject({ method: 'GET', url: '/v1/feed', headers: ip('10.0.0.1') });
    for (let i = 0; i < limits.global.max; i++) expect((await get()).statusCode).toBe(200);
    const res = await get();
    expect(res.statusCode).toBe(429);
    expect(res.json()).toEqual({ code: 'RATE_LIMITED', message: expect.any(String) });
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('keys users and IPs separately', async () => {
    const get = (headers: Record<string, string>) => app.inject({ method: 'GET', url: '/v1/feed', headers });
    for (let i = 0; i < limits.global.max; i++) await get(ip('10.0.0.2'));
    expect((await get(ip('10.0.0.2'))).statusCode).toBe(429);
    // Same IP, signed in: its own bucket.
    expect((await get({ ...ip('10.0.0.2'), 'x-user-id': 'u1' })).statusCode).toBe(200);
    // Another IP: its own bucket.
    expect((await get(ip('10.0.0.3'))).statusCode).toBe(200);
  });

  it('never limits health routes', async () => {
    for (let i = 0; i < limits.global.max * 3; i++) {
      for (const url of ['/v1/health', '/v1/health/ready']) {
        const res = await app.inject({ method: 'GET', url, headers: ip('10.0.0.4') });
        expect(res.statusCode).toBe(200);
      }
    }
  });

  it('applies the stricter per-route limit, separate from the global bucket', async () => {
    const vote = () => app.inject({ method: 'POST', url: '/v1/debates/d1/stance', headers: { 'x-user-id': 'u2' } });
    expect((await vote()).statusCode).toBe(200);
    const res = await vote();
    expect(res.statusCode).toBe(429);
    expect(res.json()).toMatchObject({ code: 'RATE_LIMITED' });
    expect(res.headers['retry-after']).toBeDefined();
    // Global bucket for the same user is untouched.
    expect((await app.inject({ method: 'GET', url: '/v1/feed', headers: { 'x-user-id': 'u2' } })).statusCode).toBe(200);
  });
});

describe('rate limit nameSpace', () => {
  let container: StartedRedisContainer;
  beforeAll(async () => {
    container = await new RedisContainer('redis:7-alpine').start();
  }, CONTAINER_START_TIMEOUT_MS);
  afterAll(() => container?.stop());

  it('apps with different nameSpaces on one Redis keep separate counters', async () => {
    const [a, b] = [await build(container.getConnectionUrl(), 'rl:a:'), await build(container.getConnectionUrl(), 'rl:b:')];
    try {
      const vote = (app: FastifyInstance) => app.inject({ method: 'POST', url: '/v1/debates/d1/stance' });
      expect((await vote(a)).statusCode).toBe(200);
      expect((await vote(a)).statusCode).toBe(429);
      expect((await vote(b)).statusCode).toBe(200);
    } finally {
      await a.close();
      await b.close();
    }
  });
});

describe('rate limit (redis down)', () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await build('redis://127.0.0.1:1');
  });
  afterAll(() => app?.close());

  it('fails open: requests pass, never 500', async () => {
    for (let i = 0; i < limits.global.max + 3; i++) {
      const res = await app.inject({ method: 'GET', url: '/v1/feed' });
      expect(res.statusCode).toBe(200);
    }
    const vote = await app.inject({ method: 'POST', url: '/v1/debates/d1/stance' });
    expect(vote.statusCode).toBe(200);
  });
});
