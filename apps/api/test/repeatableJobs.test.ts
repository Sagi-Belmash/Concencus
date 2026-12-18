import { debates, stances, type Db } from '@consensus/db';
import { serverEventSchema, type ServerEvent } from '@consensus/shared';
import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';
import { eq, sql } from 'drizzle-orm';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLOSED_PENDING_KEY } from '../src/jobs/closeDebates';
import { runJob } from '../src/jobs/queue';
import { REPEATABLE_JOBS, type JobDeps } from '../src/jobs/registry';
import { anomalyKey, burstOptionsFromEnv, DEFAULT_BURST_OPTIONS, detectVoteBursts } from '../src/jobs/voteBurst';
import { setPublisher } from '../src/services/events';
import {
  CONTAINER_START_TIMEOUT_MS,
  makeArgument,
  makeDebate,
  makeUser,
  makeVoter,
  startTestDb,
  type TestDb,
} from './testDb';

let t: TestDb;
let db: Db;
let redisC: StartedRedisContainer;
let redis: Redis;
const events: { debateId: string; event: ServerEvent }[] = [];
const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
const deps = (): JobDeps => ({ db, log, redis });
const run = (name: string, d: JobDeps = deps()) => runJob(REPEATABLE_JOBS, name, d);

beforeAll(async () => {
  [t, redisC] = await Promise.all([startTestDb(), new RedisContainer('redis:7-alpine').start()]);
  db = t.db;
  redis = new Redis(redisC.getConnectionUrl());
  setPublisher((debateId, event) => {
    events.push({ debateId, event });
  });
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  setPublisher(() => {});
  redis?.disconnect();
  await t?.stop();
  await redisC?.stop();
});
beforeEach(() => {
  events.length = 0;
  vi.clearAllMocks();
});

const debateRow = async (id: string) => (await db.select().from(debates).where(eq(debates.id, id)))[0]!;

describe('trending-score', () => {
  it('recomputes hot_score for open debates', async () => {
    const d = await makeDebate(db, await makeUser(db));
    await makeVoter(db, d, 'A');
    await db.update(debates).set({ hotScore: 0 }).where(eq(debates.id, d));
    const res = (await run('trending-score')) as { updated: number };
    expect(res.updated).toBeGreaterThanOrEqual(1);
    expect((await debateRow(d)).hotScore).toBeGreaterThan(0);
  });

  it('keeps decaying closed and locked debates so they never climb Trending', async () => {
    const author = await makeUser(db);
    const closed = await makeDebate(db, author, { status: 'closed' });
    const locked = await makeDebate(db, author, { status: 'locked' });
    // Stale peak scores, as if frozen at the moment they closed / were locked.
    await db.update(debates).set({ hotScore: 5 }).where(eq(debates.id, closed));
    await db.update(debates).set({ hotScore: 5 }).where(eq(debates.id, locked));
    await run('trending-score');
    expect((await debateRow(closed)).hotScore).toBeLessThan(5);
    expect((await debateRow(locked)).hotScore).toBeLessThan(5);
  });
});

describe('close-ended-debates', () => {
  it('closes debates past ends_at and publishes a valid debate.closed once', async () => {
    const author = await makeUser(db);
    const ended = await makeDebate(db, author, { endsAt: new Date(Date.now() + 60_000) });
    const future = await makeDebate(db, author, { endsAt: new Date(Date.now() + 3_600_000) });
    await makeVoter(db, ended, 'A');
    await makeVoter(db, ended, 'A');
    await makeVoter(db, ended, 'B');
    await makeArgument(db, { debateId: ended, authorId: author, side: 'A' });
    await db.execute(sql`update debates set ends_at = now() - interval '1 second' where id = ${ended}`);

    const res = (await run('close-ended-debates')) as { closed: string[] };
    expect(res.closed).toContain(ended);
    expect(res.closed).not.toContain(future);
    expect((await debateRow(ended)).status).toBe('closed');
    expect((await debateRow(future)).status).toBe('open');

    const mine = events.filter((e) => e.debateId === ended && e.event.type === 'debate.closed');
    expect(mine).toHaveLength(1);
    const ev = serverEventSchema.parse(mine[0]!.event);
    expect(ev).toMatchObject({ type: 'debate.closed', debateId: ended, result: { votesA: 2, votesB: 1, winner: 'A' } });

    // Idempotent: a second run closes nothing new and publishes nothing for it.
    events.length = 0;
    const again = (await run('close-ended-debates')) as { closed: string[] };
    expect(again.closed).not.toContain(ended);
    expect(events.filter((e) => e.event.type === 'debate.closed' && e.debateId === ended)).toHaveLength(0);
  });

  it('closes a locked debate at ends_at too', async () => {
    const d = await makeDebate(db, await makeUser(db), { status: 'locked' });
    await db.execute(sql`update debates set ends_at = now() - interval '1 second' where id = ${d}`);
    const res = (await run('close-ended-debates')) as { closed: string[] };
    expect(res.closed).toContain(d);
    expect((await debateRow(d)).status).toBe('closed');
    expect(events.some((e) => e.debateId === d && e.event.type === 'debate.closed')).toBe(true);
  });

  it('retries debate.closed for ids left pending by an earlier run, then clears them', async () => {
    // As if the last run flipped the status, then crashed before publishing.
    const d = await makeDebate(db, await makeUser(db), { status: 'closed' });
    await redis.sadd(CLOSED_PENDING_KEY, d);

    const res = (await run('close-ended-debates')) as { closed: string[] };
    expect(res.closed).not.toContain(d);
    expect(events.filter((e) => e.debateId === d && e.event.type === 'debate.closed')).toHaveLength(1);
    expect(await redis.sismember(CLOSED_PENDING_KEY, d)).toBe(0);

    events.length = 0;
    await run('close-ended-debates');
    expect(events.filter((e) => e.debateId === d)).toHaveLength(0);
  });
});

describe('reconcile-counters', () => {
  it('fixes drifted counters and alerts with the ids', async () => {
    const d = await makeDebate(db, await makeUser(db));
    await makeVoter(db, d, 'B');
    await db.update(debates).set({ votesA: 99 }).where(eq(debates.id, d));

    const res = (await run('reconcile-counters')) as { debates: string[] };
    expect(res.debates).toContain(d);
    expect(await debateRow(d)).toMatchObject({ votesA: 0, votesB: 1 });
    expect(log.error).toHaveBeenCalledWith(
      expect.objectContaining({ debates: expect.arrayContaining([d]) }),
      expect.stringContaining('drifted'),
    );
  });

  it('stays quiet when nothing drifted', async () => {
    await run('reconcile-counters');
    vi.clearAllMocks();
    const res = (await run('reconcile-counters')) as { debates: string[]; arguments: string[]; users: string[] };
    expect([...res.debates, ...res.arguments, ...res.users]).toEqual([]);
    expect(log.error).toHaveBeenCalledTimes(0);
  });
});

describe('vote-burst', () => {
  const opts = { ...DEFAULT_BURST_OPTIONS, min: 5, ratio: 5 };
  const age = async (id: string, hours: number) =>
    db.execute(sql`update debates set created_at = now() - make_interval(hours => ${hours}) where id = ${id}`);

  async function votes(debateId: string, n: number, agoSec = 0) {
    for (let i = 0; i < n; i++) {
      const u = await makeVoter(db, debateId, i % 2 ? 'A' : 'B');
      if (agoSec) {
        await db.execute(
          sql`update stances set created_at = now() - make_interval(secs => ${agoSec}) where user_id = ${u}`,
        );
      }
    }
  }

  it('flags a burst in Redis with a TTL and a warn log', async () => {
    const d = await makeDebate(db, await makeUser(db));
    await age(d, 1);
    await votes(d, 6);
    const bursts = await detectVoteBursts(db, redis, log, opts);
    expect(bursts.map((b) => b.debateId)).toContain(d);
    const stored = JSON.parse((await redis.get(anomalyKey(d)))!);
    expect(stored).toMatchObject({ debateId: d, recent: 6, windowMs: opts.windowMs });
    const ttl = await redis.ttl(anomalyKey(d));
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(opts.ttlSec);
    expect(log.warn).toHaveBeenCalledWith(expect.objectContaining({ debateId: d }), expect.any(String));
  });

  it('ignores debates below the minimum or in line with their baseline', async () => {
    const quiet = await makeDebate(db, await makeUser(db));
    await votes(quiet, 4);
    const bursts = await detectVoteBursts(db, redis, log, opts);
    expect(bursts.map((b) => b.debateId)).not.toContain(quiet);
    expect(await redis.exists(anomalyKey(quiet))).toBe(0);

    // Aged 1 h, so only baselineMs (10 min → 1 prior window) can make the baseline 2.
    const steady = await makeDebate(db, await makeUser(db));
    await age(steady, 1);
    await votes(steady, 6);
    await votes(steady, 2, opts.windowMs / 1000 + 60);
    const res = await detectVoteBursts(db, redis, log, { ...opts, baselineMs: opts.windowMs * 2 });
    // 6 recent vs baseline 2 per window → 6 < 5 × 2: not a burst.
    expect(res.map((b) => b.debateId)).not.toContain(steady);
    expect(await db.select().from(stances).where(eq(stances.debateId, steady))).toHaveLength(8);
  });

  it('compares a young debate with its own launch traffic, not a mostly empty 24 h', async () => {
    // Same traffic on both: 22 votes 30 min ago, then 6 in the last window.
    const young = await makeDebate(db, await makeUser(db));
    const old = await makeDebate(db, await makeUser(db));
    await age(young, 1);
    await age(old, 48);
    for (const d of [young, old]) {
      await votes(d, 22, 30 * 60);
      await votes(d, 6);
    }
    const ids = (await detectVoteBursts(db, redis, log, opts)).map((b) => b.debateId);
    // Young: 22 votes over 11 prior windows → baseline 2; 6 < 5 × 2, normal launch traffic.
    expect(ids).not.toContain(young);
    // Old: the same 22 spread over 287 prior windows → baseline ≈ 0.08; 6 is a burst.
    expect(ids).toContain(old);
  });

  it('never flags a debate younger than two windows (no baseline yet)', async () => {
    const fresh = await makeDebate(db, await makeUser(db));
    await votes(fresh, 40);
    const ids = (await detectVoteBursts(db, redis, log, opts)).map((b) => b.debateId);
    expect(ids).not.toContain(fresh);
  });

  it('still logs and returns every burst when the Redis write fails', async () => {
    const a = await makeDebate(db, await makeUser(db));
    const b = await makeDebate(db, await makeUser(db));
    for (const d of [a, b]) {
      await age(d, 1);
      await votes(d, 6);
    }
    const broken = { set: () => Promise.reject(new Error('redis down')) } as unknown as Redis;
    const ids = (await detectVoteBursts(db, broken, log, opts)).map((x) => x.debateId);
    expect(ids).toEqual(expect.arrayContaining([a, b]));
    expect(log.warn).toHaveBeenCalledWith(expect.objectContaining({ debateId: b }), expect.any(String));
    expect(log.error).toHaveBeenCalledWith(expect.objectContaining({ debateId: a }), expect.any(String));
  });

  it('falls back to defaults on a bad VOTE_BURST_* env value instead of failing every run', () => {
    expect(burstOptionsFromEnv({ VOTE_BURST_MIN: '' }, log)).toEqual(DEFAULT_BURST_OPTIONS);
    expect(log.error).toHaveBeenCalledWith(expect.anything(), expect.stringContaining('VOTE_BURST'));
    expect(burstOptionsFromEnv({ VOTE_BURST_MIN: '7' }).min).toBe(7);
  });

  it('skips with a warning when the job has no Redis client', async () => {
    await expect(run('vote-burst', { db, log })).resolves.toEqual({ flagged: 0 });
    expect(log.warn).toHaveBeenCalledWith({}, expect.stringContaining('no redis'));
  });
});
