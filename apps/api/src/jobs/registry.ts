import { refreshHotScores, type Db } from '@consensus/db';
import type { Redis } from 'ioredis';
import { closeDebates } from './closeDebates';
import { purgeDeletedUsers } from './purgeDeletedUsers';
import { reconcile } from './reconcile';
import { MINUTE_MS, type JobLogger } from './types';
import { DEFAULT_BURST_OPTIONS, detectVoteBursts, type BurstOptions } from './voteBurst';

const DAY_MS = 24 * 60 * MINUTE_MS;

/** What a job processor gets: the API's own db + logger (workers run inside the API process). */
export type JobDeps = {
  db: Db;
  log: JobLogger;
  /** The API's shared client; jobs that need Redis skip (with a warning) when it is absent. */
  redis?: Redis;
  /** Vote-burst thresholds, read from env once at boot; defaults when absent. */
  voteBurst?: BurstOptions;
};

export type RepeatableJob = {
  /** Also the BullMQ job scheduler id: stable, so restarts upsert instead of duplicating. */
  name: string;
  everyMs: number;
  run: (deps: JobDeps) => Promise<unknown>;
};

/**
 * Every repeatable job, in one place. C3: add trending score, close-at-ends_at,
 * nightly reconcile, … here; queue.ts schedules and runs them.
 */
export const REPEATABLE_JOBS: readonly RepeatableJob[] = [
  {
    name: 'purge-deleted-users',
    everyMs: DAY_MS,
    run: async ({ db, log }) => {
      const res = await purgeDeletedUsers(db, { log });
      log.info(
        { erased: res.userIds.length, purged: res.purgedIds.length, images: res.imageKeys.length },
        'purge-deleted-users done',
      );
      return { erased: res.userIds.length, purged: res.purgedIds.length };
    },
  },
  { name: 'trending-score', everyMs: 5 * MINUTE_MS, run: async ({ db }) => ({ updated: await refreshHotScores(db) }) },
  {
    name: 'close-ended-debates',
    everyMs: MINUTE_MS,
    run: async ({ db, log, redis }) => {
      const res = await closeDebates(db, log, redis);
      if (res.closed.length > 0) log.info(res, 'close-ended-debates done');
      return res;
    },
  },
  { name: 'reconcile-counters', everyMs: DAY_MS, run: ({ db, log }) => reconcile(db, log) },
  {
    name: 'vote-burst',
    everyMs: 5 * MINUTE_MS,
    run: async ({ db, log, redis, voteBurst }) => {
      if (!redis) {
        log.warn({}, 'vote-burst: no redis client; skipped');
        return { flagged: 0 };
      }
      return { flagged: (await detectVoteBursts(db, redis, log, voteBurst ?? DEFAULT_BURST_OPTIONS)).length };
    },
  },
];
