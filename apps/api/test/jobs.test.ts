import { users, type Db } from '@consensus/db';
import { PURGE_AFTER_MS } from '@consensus/shared';
import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';
import { QueueEvents } from 'bullmq';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { startJobs, type JobRunner } from '../src/jobs/queue';
import { REPEATABLE_JOBS, type JobDeps } from '../src/jobs/registry';
import { setAuthUserDeleter } from '../src/services/account';
import { CONTAINER_START_TIMEOUT_MS, makeUser, startTestDb, type TestDb } from './testDb';

const QUEUE = 'jobs-test';
const PURGE = 'purge-deleted-users';
let t: TestDb;
let db: Db;
let redis: StartedRedisContainer;
const runners: JobRunner[] = [];
const log: JobDeps['log'] = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

beforeAll(async () => {
  [t, redis] = await Promise.all([startTestDb(), new RedisContainer('redis:7-alpine').start()]);
  db = t.db;
  setAuthUserDeleter(async () => {});
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  setAuthUserDeleter(null);
  await Promise.all(runners.map((r) => r.close()));
  await t?.stop();
  await redis?.stop();
});

const start = () => {
  const r = startJobs({ redisUrl: redis.getConnectionUrl(), deps: { db, log }, queueName: QUEUE });
  runners.push(r);
  return r;
};

describe('jobs queue', () => {
  it('registers each repeatable once, even when started twice (restart)', async () => {
    const a = start();
    start();
    await vi.waitFor(
      async () => {
        const schedulers = await a.queue.getJobSchedulers();
        expect(schedulers.map((s) => s.key).sort()).toEqual(REPEATABLE_JOBS.map((j) => j.name).sort());
      },
      { timeout: 10_000 },
    );
    expect(await a.queue.getJobSchedulersCount()).toBe(REPEATABLE_JOBS.length);
    const purge = (await a.queue.getJobSchedulers()).find((s) => s.key === PURGE);
    expect(Number(purge?.every)).toBe(24 * 60 * 60 * 1000);
  });

  it('the worker runs the purge processor', async () => {
    const u = await makeUser(db);
    await db.execute(
      sql`update users set deleted_at = now() - make_interval(secs => ${PURGE_AFTER_MS / 1000 + 3600}), status = 'deleted' where id = ${u}`,
    );
    const { queue } = runners[0] ?? start();
    const events = new QueueEvents(QUEUE, { connection: { url: redis.getConnectionUrl() } });
    try {
      await events.waitUntilReady();
      const job = await queue.add(PURGE, {});
      const result = await job.waitUntilFinished(events, 15_000);
      expect(result).toMatchObject({ purged: expect.any(Number) });
    } finally {
      await events.close();
    }
    const [row] = await db.select({ authId: users.authId }).from(users).where(eq(users.id, u));
    expect(row?.authId).toBe(`purged:${u}`);
  });
});
