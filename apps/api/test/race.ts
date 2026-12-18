import type { Db, Tx } from '@consensus/db';
import { isAppError, type ErrorCode } from '@consensus/shared';
import { sql } from 'drizzle-orm';
import { setTimeout as sleep } from 'node:timers/promises';

/** Max time to wait for the racing write to block on a row lock, and how often to check. */
const LOCK_WAIT_TIMEOUT_MS = 10_000;
const LOCK_POLL_MS = 20;

/** Polls Postgres until some backend is blocked on a lock (no fixed sleeps: no flakes). */
async function untilAWriteWaitsOnALock(db: Db) {
  const deadline = Date.now() + LOCK_WAIT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const [row] = await db.execute<{ n: number }>(
      sql`select count(*)::int as n from pg_stat_activity
          where datname = current_database() and wait_event_type = 'Lock'`,
    );
    if (row && row.n > 0) return;
    await sleep(LOCK_POLL_MS);
  }
  throw new Error('the racing write never blocked on a lock');
}

/**
 * Same pattern as A2's concurrency test: `change` runs in a transaction that stays open
 * (holding its row locks) while `write` starts, and commits once `write` is blocked.
 * Returns 'ok' or the error code `write` failed with.
 */
export async function raceWith(db: Db, change: (tx: Tx) => Promise<unknown>, write: () => Promise<unknown>) {
  let changed!: () => void;
  let release!: () => void;
  const isChanged = new Promise<void>((r) => (changed = r));
  const released = new Promise<void>((r) => (release = r));
  const other = db.transaction(async (tx) => {
    await change(tx);
    changed();
    await released;
  });
  await isChanged;
  const result = write().then(
    () => 'ok' as const,
    (e: unknown): ErrorCode | 'INTERNAL' => (isAppError(e) ? e.code : 'INTERNAL'),
  );
  await untilAWriteWaitsOnALock(db);
  release();
  await other;
  return result;
}
