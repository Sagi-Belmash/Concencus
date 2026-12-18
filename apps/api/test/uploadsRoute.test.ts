import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, type App } from '../src/app';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import { env } from '../src/env';
import { CONTAINER_START_TIMEOUT_MS, makeUser, startTestDb, type TestDb } from './testDb';

let t: TestDb;
let app: App;
let noR2App: App;

beforeAll(async () => {
  process.env.AUTH_STUB = '1';
  t = await startTestDb();
  const base = { ...env, NODE_ENV: 'test' as const, DATABASE_URL: t.url };
  app = await buildApp({
    ...base,
    R2_ACCOUNT_ID: 'acc',
    R2_ACCESS_KEY_ID: 'k',
    R2_SECRET_ACCESS_KEY: 's',
    R2_BUCKET: 'b',
  });
  noR2App = await buildApp({
    ...base,
    R2_ACCOUNT_ID: undefined,
    R2_ACCESS_KEY_ID: undefined,
    R2_SECRET_ACCESS_KEY: undefined,
    R2_BUCKET: undefined,
  });
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  delete process.env.AUTH_STUB;
  await app?.close();
  await noR2App?.close();
  await t?.stop();
});

const payload = { contentType: 'image/png', contentLength: 100 };

describe('POST /v1/uploads', () => {
  it('uses the R2 config passed to buildApp', async () => {
    const u = await makeUser(t.db);
    const res = await app.inject({ method: 'POST', url: '/v1/uploads', headers: { [STUB_USER_HEADER]: u }, payload });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ uploadUrl: string; imageKey: string }>();
    expect(body.imageKey.startsWith(`u/${u}/`)).toBe(true);
    expect(body.imageKey.endsWith('.png')).toBe(true);
    const url = new URL(body.uploadUrl);
    expect(url.host).toBe('acc.r2.cloudflarestorage.com');
    expect(url.pathname.startsWith('/b/')).toBe(true);
  });

  it('500 INTERNAL when the app has no R2 config', async () => {
    const u = await makeUser(t.db);
    const res = await noR2App.inject({
      method: 'POST',
      url: '/v1/uploads',
      headers: { [STUB_USER_HEADER]: u },
      payload,
    });
    expect(res.statusCode).toBe(500);
    expect(res.json()).toMatchObject({ code: 'INTERNAL' });
  });
});
