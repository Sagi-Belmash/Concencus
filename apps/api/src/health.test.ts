import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { env } from './env';

// Point at closed ports so the readiness probe must report both dependencies down.
const app = await buildApp({
  ...env,
  NODE_ENV: 'test',
  DATABASE_URL: 'postgres://nobody:nobody@127.0.0.1:1/none',
  REDIS_URL: 'redis://127.0.0.1:1',
});
afterAll(() => app.close());

describe('health', () => {
  it('liveness stays 200 even when dependencies are down', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/health' });
    expect(res.statusCode).toBe(200);
  });

  it('readiness returns 503 with per-dependency status', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/health/ready' });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ ok: false, db: false, redis: false });
  }, 10_000);
});
