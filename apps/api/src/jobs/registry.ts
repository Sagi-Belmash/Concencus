import type { Db } from '@consensus/db';
import type { Logger } from '../services/account';
import { purgeDeletedUsers } from './purgeDeletedUsers';

const DAY_MS = 24 * 60 * 60 * 1000;

/** What a job processor gets: the API's own db + logger (workers run inside the API process). */
export type JobDeps = { db: Db; log: Logger & { info: (obj: unknown, msg?: string) => void } };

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
];
