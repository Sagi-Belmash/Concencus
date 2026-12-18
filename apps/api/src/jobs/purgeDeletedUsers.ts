import { argumentsTable, blocks, mindChanges, notifications, users, type Db } from '@consensus/db';
import { PURGE_AFTER_MS } from '@consensus/shared';
import { and, eq, inArray, isNotNull, like, lt, not, or } from 'drizzle-orm';
import { deletedUsername } from '../services/account';

const DAY_MS = 24 * 60 * 60 * 1000;
const PURGED_AUTH_PREFIX = 'purged:';

/**
 * Job descriptor. TODO(C3): schedule with BullMQ as a repeatable job every `everyMs`,
 * calling `purgeDeletedUsers(app.db)`, then pass `imageKeys` to C4's R2 delete.
 */
export const PURGE_JOB = { name: 'purge-deleted-users', everyMs: DAY_MS } as const;

export type PurgeResult = { userIds: string[]; imageKeys: string[] };

/**
 * Hard-erases what's left of accounts deleted more than PURGE_AFTER_MS ago.
 *
 * The `users` row itself is kept as an anonymous shell: debates, arguments, stances,
 * mind_changes and reactions reference it (NOT NULL FKs), and the nightly reconcile
 * rebuilds public totals from those rows, so deleting them would change vote counts.
 * The shell holds no PII: no auth id, name, email, bio, avatar, notes or image keys.
 * Idempotent: purged users are skipped by their `purged:` auth id.
 */
export async function purgeDeletedUsers(db: Db, now: Date = new Date()): Promise<PurgeResult> {
  const cutoff = new Date(now.getTime() - PURGE_AFTER_MS);
  const due = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(isNotNull(users.deletedAt), lt(users.deletedAt, cutoff), not(like(users.authId, `${PURGED_AUTH_PREFIX}%`))),
    );
  const userIds = due.map((u) => u.id);
  if (userIds.length === 0) return { userIds, imageKeys: [] };

  const imageKeys = await db.transaction(async (tx) => {
    for (const id of userIds) {
      await tx
        .update(users)
        .set({
          authId: `${PURGED_AUTH_PREFIX}${id}`,
          username: deletedUsername(id),
          displayName: null,
          email: null,
          bio: null,
          avatarKey: null,
          showVotes: false,
          status: 'deleted',
        })
        .where(eq(users.id, id));
    }
    const withImage = and(inArray(argumentsTable.authorId, userIds), isNotNull(argumentsTable.imageKey));
    const imgs = await tx.select({ key: argumentsTable.imageKey }).from(argumentsTable).where(withImage).for('update');
    await tx.update(argumentsTable).set({ imageKey: null, imageStatus: null }).where(withImage);
    // Mind-change notes are private free text, not posts: erase them; the row stays (it is counted).
    await tx
      .update(mindChanges)
      .set({ note: null })
      .where(and(inArray(mindChanges.userId, userIds), isNotNull(mindChanges.note)));
    await tx
      .delete(blocks)
      .where(or(inArray(blocks.blockerId, userIds), inArray(blocks.blockedId, userIds)));
    await tx.delete(notifications).where(inArray(notifications.userId, userIds));
    return imgs.map((r) => r.key).filter((k): k is string => k !== null);
  });

  return { userIds, imageKeys };
}
