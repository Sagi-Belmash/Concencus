import { reconcileCounters, type Db } from '@consensus/db';
import type { Logger } from '../services/account';

type Drift = Awaited<ReturnType<typeof reconcileCounters>>;

/**
 * Nightly: rebuilds every denormalized counter from its source rows.
 * Any drift means a write path skipped its `col = col + 1`, so it is logged at error (alert).
 */
export async function reconcile(db: Db, log: Logger): Promise<Drift> {
  const drift = await reconcileCounters(db);
  if (drift.debates.length + drift.arguments.length + drift.users.length > 0) {
    log.error(drift, 'reconcile: counters drifted (fixed)');
  }
  return drift;
}
