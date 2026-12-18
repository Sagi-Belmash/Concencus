import { argumentsTable, blocks, mindChanges, notifications, users, type Db } from '@consensus/db';
import { PURGE_AFTER_MS } from '@consensus/shared';
import { and, asc, eq, gt, inArray, isNotNull, like, lt, not, or } from 'drizzle-orm';
import { deletedUsername, eraseImages, getAuthUserDeleter, type Logger } from '../services/account';

const DAY_MS = 24 * 60 * 60 * 1000;
const PURGED_AUTH_PREFIX = 'purged:';
const BATCH_SIZE = 100;

/**
 * Job descriptor. TODO(C3): schedule as a repeatable BullMQ job every `everyMs` inside the
 * API process, calling `purgeDeletedUsers(app.db, { log: app.log })`. BullMQ is not a
 * dependency yet, so nothing runs this today.
 */
export const PURGE_JOB = { name: 'purge-deleted-users', everyMs: DAY_MS } as const;

export type PurgeResult = {
  /** Users whose PII was erased this run (includes ones still waiting for the Clerk delete). */
  userIds: string[];
  /** Users fully purged: Clerk identity gone, auth_id rewritten. */
  purgedIds: string[];
  /** Image keys confirmed deleted and cleared. */
  imageKeys: string[];
};

type PurgeOptions = { now?: Date; log?: Logger; batchSize?: number };

const silent: Logger = { error: () => {}, warn: () => {} };

/**
 * Hard-erases what's left of accounts deleted more than PURGE_AFTER_MS ago.
 *
 * The `users` row itself is kept as an anonymous shell: debates, arguments, stances,
 * mind_changes and reactions reference it (NOT NULL FKs), and the nightly reconcile
 * rebuilds public totals from those rows, so deleting them would change vote counts.
 *
 * Per user: retry the Clerk delete first; only when it is confirmed is auth_id rewritten
 * to `purged:<id>` (otherwise the live Clerk user could sign in to a fresh account).
 * Image keys are cleared only after the image deleter confirms them. Anything not
 * confirmed is left in place and retried next run. Idempotent.
 */
export async function purgeDeletedUsers(db: Db, opts: PurgeOptions = {}): Promise<PurgeResult> {
  const now = opts.now ?? new Date();
  const log = opts.log ?? silent;
  const batchSize = opts.batchSize ?? BATCH_SIZE;
  const cutoff = new Date(now.getTime() - PURGE_AFTER_MS);
  const result: PurgeResult = { userIds: [], purgedIds: [], imageKeys: [] };
  let afterId: string | null = null;

  for (;;) {
    const due: { id: string; authId: string; avatarKey: string | null }[] = await db
      .select({ id: users.id, authId: users.authId, avatarKey: users.avatarKey })
      .from(users)
      .where(
        and(
          isNotNull(users.deletedAt),
          lt(users.deletedAt, cutoff),
          not(like(users.authId, `${PURGED_AUTH_PREFIX}%`)),
          afterId ? gt(users.id, afterId) : undefined,
        ),
      )
      .orderBy(asc(users.id))
      .limit(batchSize);
    if (due.length === 0) break;
    afterId = due[due.length - 1]!.id;
    await purgeBatch(db, due, log, result);
    if (due.length < batchSize) break;
  }
  return result;
}

async function purgeBatch(
  db: Db,
  due: { id: string; authId: string; avatarKey: string | null }[],
  log: Logger,
  result: PurgeResult,
) {
  const userIds = due.map((u) => u.id);

  // 1. External identity first, outside any transaction.
  const deleter = getAuthUserDeleter();
  const authGone = new Set<string>();
  for (const u of due) {
    if (!deleter) {
      log.warn({ userId: u.id }, 'purge: Clerk not configured; auth_id kept, will retry');
      continue;
    }
    try {
      await deleter(u.authId);
      authGone.add(u.id);
    } catch (err) {
      log.error({ err, userId: u.id }, 'purge: Clerk user delete failed; auth_id kept, will retry');
    }
  }

  // 2. Images: delete objects, then clear only confirmed keys.
  const imgs = await db
    .select({ key: argumentsTable.imageKey })
    .from(argumentsTable)
    .where(and(inArray(argumentsTable.authorId, userIds), isNotNull(argumentsTable.imageKey)));
  const keys = [
    ...imgs.map((r) => r.key),
    ...due.map((u) => u.avatarKey),
  ].filter((k): k is string => k !== null);
  result.imageKeys.push(...(await eraseImages(db, userIds, keys, log)));

  // 3. Remaining PII, one transaction.
  await db.transaction(async (tx) => {
    for (const u of due) {
      await tx
        .update(users)
        .set({
          ...(authGone.has(u.id) ? { authId: `${PURGED_AUTH_PREFIX}${u.id}` } : {}),
          username: deletedUsername(u.id),
          displayName: null,
          email: null,
          bio: null,
          showVotes: false,
          status: 'deleted',
        })
        .where(eq(users.id, u.id));
    }
    // Mind-change notes are private free text, not posts: erase them; the row stays (it is counted).
    await tx
      .update(mindChanges)
      .set({ note: null })
      .where(and(inArray(mindChanges.userId, userIds), isNotNull(mindChanges.note)));
    await tx.delete(blocks).where(or(inArray(blocks.blockerId, userIds), inArray(blocks.blockedId, userIds)));
    await tx.delete(notifications).where(inArray(notifications.userId, userIds));
  });

  result.userIds.push(...userIds);
  result.purgedIds.push(...userIds.filter((id) => authGone.has(id)));
}
