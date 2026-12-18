import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from './app.js';
import { env } from './env.js';

const app = await buildApp({ ...env, NODE_ENV: 'test' });
afterAll(() => app.close());

describe('scaffold', () => {
  it('GET /v1/health returns ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true });
  });

  it('unknown route returns { code, message }', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/nope' });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ code: 'NOT_FOUND', message: 'Route not found' });
  });
});
