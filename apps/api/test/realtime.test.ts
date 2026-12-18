import { randomUUID } from 'node:crypto';
import { type Db } from '@consensus/db';
import type { ServerEvent } from '@consensus/shared';
import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, type App } from '../src/app';
import { env } from '../src/env';
import { MAX_SOCKETS_PER_IP } from '../src/realtime/plugin';
import { COUNTS_THROTTLE_MS } from '../src/realtime/publisher';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import { CONTAINER_START_TIMEOUT_MS, makeArgument, makeDebate, makeUser, startTestDb, type TestDb } from './testDb';

let t: TestDb;
let redis: StartedRedisContainer;
let db: Db;
let app: App;
let wsUrl: string;

beforeAll(async () => {
  process.env.AUTH_STUB = '1';
  [t, redis] = await Promise.all([startTestDb(), new RedisContainer('redis:7-alpine').start()]);
  db = t.db;
  const testEnv = { ...env, NODE_ENV: 'test' as const, DATABASE_URL: t.url, REDIS_URL: redis.getConnectionUrl() };
  app = await buildApp(testEnv, { realtime: true });
  const address = await app.listen({ host: '127.0.0.1', port: 0 });
  wsUrl = `${address.replace(/^http/, 'ws')}/v1/ws`;
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  delete process.env.AUTH_STUB;
  await app?.close();
  await Promise.all([t?.stop(), redis?.stop()]);
});

/** A WS client that records every event it gets. */
async function connect() {
  const ws = new WebSocket(wsUrl);
  const events: ServerEvent[] = [];
  const closed = new Promise<number>((resolve) => ws.addEventListener('close', (e) => resolve(e.code)));
  ws.addEventListener('message', (m) => events.push(JSON.parse(String(m.data)) as ServerEvent));
  await new Promise<void>((resolve, reject) => {
    ws.addEventListener('open', () => resolve());
    ws.addEventListener('error', () => reject(new Error('ws failed to open')));
  });
  const send = (msg: object) => ws.send(JSON.stringify(msg));
  /** Round-trips a ping so earlier subscribe messages are surely processed. */
  const sync = async () => {
    const before = events.filter((e) => e.type === 'pong').length;
    send({ type: 'ping' });
    await until(() => events.filter((e) => e.type === 'pong').length > before);
  };
  return { ws, events, send, sync, closed, of: (type: string) => events.filter((e) => e.type === type) };
}

/** Retries the handshake until the server accepts sockets again. */
async function connectWhenBack(timeoutMs = 10_000) {
  const start = Date.now();
  for (;;) {
    try {
      return await connect();
    } catch (err) {
      if (Date.now() - start > timeoutMs) throw err;
      await new Promise((r) => setTimeout(r, 200));
    }
  }
}

async function until(check: () => boolean, timeoutMs = 3000) {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('timed out waiting');
    await new Promise((r) => setTimeout(r, 20));
  }
}

const vote = (debateId: string, userId: string, side: 'A' | 'B') =>
  app.inject({
    method: 'POST',
    url: `/v1/debates/${debateId}/stance`,
    headers: { [STUB_USER_HEADER]: userId, 'idempotency-key': randomUUID() },
    payload: { side },
  });

describe('realtime /v1/ws', () => {
  it('a vote over HTTP reaches a subscribed socket as counts.updated; other debates stay quiet', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const other = await makeDebate(db, await makeUser(db));
    const c = await connect();
    c.send({ type: 'subscribe', debateId: d });
    await c.sync();

    const [voter, otherVoter] = [await makeUser(db), await makeUser(db)];
    const started = Date.now();
    expect((await vote(d, voter, 'A')).statusCode).toBe(201);
    expect((await vote(other, otherVoter, 'A')).statusCode).toBe(201);
    await until(() => c.of('counts.updated').length === 1);
    expect(Date.now() - started).toBeLessThan(1000);
    expect(c.of('counts.updated')[0]).toMatchObject({ debateId: d, counts: { votesA: 1, votesB: 0 } });
    c.ws.close();
  });

  it('throttles counts.updated to 1/s per debate and ends on the latest counts', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const c = await connect();
    c.send({ type: 'subscribe', debateId: d });
    await c.sync();

    const voters = await Promise.all(Array.from({ length: 5 }, () => makeUser(db)));
    const started = Date.now();
    for (const [i, u] of voters.entries()) await vote(d, u, i % 2 ? 'B' : 'A');
    const elapsed = Date.now() - started;
    await until(() => lastVotes() === 5, 3000);
    function lastVotes() {
      const e = c.of('counts.updated').at(-1);
      return e?.type === 'counts.updated' ? e.counts.votesA + e.counts.votesB : 0;
    }
    // Leading event + at most one per window the votes spanned; the last one has the final counts.
    const sent = c.of('counts.updated').length;
    expect(sent).toBeLessThan(5);
    expect(sent).toBeLessThanOrEqual(1 + Math.ceil(elapsed / COUNTS_THROTTLE_MS));
    expect(c.of('counts.updated').at(-1)).toMatchObject({ counts: { votesA: 3, votesB: 2 } });
    c.ws.close();
  }, 10_000);

  it('unsubscribe stops events; argument.created passes through unthrottled', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const author = await makeUser(db);
    expect((await vote(d, author, 'A')).statusCode).toBe(201);
    const c = await connect();
    c.send({ type: 'subscribe', debateId: d });
    await c.sync();

    const post = (body: string) =>
      app.inject({
        method: 'POST',
        url: `/v1/debates/${d}/arguments`,
        headers: { [STUB_USER_HEADER]: author },
        payload: { body },
      });
    expect((await post('First point')).statusCode).toBe(201);
    expect((await post('Second point')).statusCode).toBe(201);
    await until(() => c.of('argument.created').length === 2);

    c.send({ type: 'unsubscribe', debateId: d });
    await c.sync();
    // Let the throttle window flush anything still pending from the posts above.
    await new Promise((r) => setTimeout(r, COUNTS_THROTTLE_MS + 200));
    const seen = c.events.length;
    await vote(d, await makeUser(db), 'B');
    await new Promise((r) => setTimeout(r, COUNTS_THROTTLE_MS + 200));
    expect(c.events.slice(seen).filter((e) => e.type !== 'pong')).toEqual([]);
    c.ws.close();
  }, 10_000);

  it('ignores junk messages, answers ping, and needs no auth', async () => {
    const c = await connect();
    c.ws.send('not json');
    c.send({ type: 'subscribe', debateId: 'not-a-uuid' });
    c.send({ type: 'nope' });
    await c.sync();
    expect(c.events).toEqual([{ type: 'pong' }]);
    c.ws.close();
  });

  it('mind.changed reaches watchers', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const bAuthor = await makeUser(db);
    await vote(d, bAuthor, 'B');
    const arg = await makeArgument(db, { debateId: d, authorId: bAuthor, side: 'B' });
    const switcher = await makeUser(db);
    await vote(d, switcher, 'A');
    const c = await connect();
    c.send({ type: 'subscribe', debateId: d });
    await c.sync();

    const res = await app.inject({
      method: 'POST',
      url: `/v1/debates/${d}/mind-change`,
      headers: { [STUB_USER_HEADER]: switcher, 'idempotency-key': randomUUID() },
      payload: { creditedArgumentId: arg },
    });
    expect(res.statusCode).toBe(200);
    await until(() => c.of('mind.changed').length === 1);
    expect(c.of('mind.changed')[0]).toMatchObject({ toSide: 'B', creditedArgumentId: arg, creditedPersuadedCount: 1 });
    await until(() => c.events.some((e) => e.type === 'counts.updated' && e.counts.changesToB === 1));
    c.ws.close();
  });

  it('the handshake route is rate limited', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/ws' });
    expect(res.headers['x-ratelimit-limit']).toBeDefined();
  });

  it(`refuses more than ${MAX_SOCKETS_PER_IP} open sockets per IP, and frees the slot on close`, async () => {
    const open = await Promise.all(Array.from({ length: MAX_SOCKETS_PER_IP }, () => connect()));
    await expect(connect()).rejects.toThrow('ws failed to open');
    const first = open[0]!;
    first.ws.close();
    await first.closed;
    const again = await connectWhenBack(3000);
    for (const c of [...open.slice(1), again]) c.ws.close();
  }, 20_000);

  // Keep last: it knocks out the API's Redis subscriber.
  it('when the Redis subscriber drops: sockets are closed, new ones refused, then service resumes', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const c = await connect();
    c.send({ type: 'subscribe', debateId: d });
    await c.sync();

    const admin = new Redis(redis.getConnectionUrl());
    try {
      // Kill the subscriber connection, then hold Redis paused so it can't come straight back.
      await admin.pipeline().client('KILL', 'TYPE', 'pubsub').client('PAUSE', '1500', 'ALL').exec();
      // 1013 = try again later: the client reconnects with backoff and polls meanwhile.
      expect(await c.closed).toBe(1013);
      await expect(connect()).rejects.toThrow('ws failed to open');

      // Redis back: the subscriber resubscribes and sockets work again.
      const f = await connectWhenBack();
      f.send({ type: 'subscribe', debateId: d });
      await f.sync();
      expect((await vote(d, await makeUser(db), 'A')).statusCode).toBe(201);
      await until(() => f.of('counts.updated').length === 1);
      f.ws.close();
    } finally {
      admin.disconnect();
    }
  }, 20_000);
});
