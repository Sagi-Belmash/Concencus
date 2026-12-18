import { argumentsTable, blocks, notifications, users, type Db } from '@consensus/db';
import { and, eq, inArray, isNotNull, or } from 'drizzle-orm';
import { env } from '../env';

/** Removes the sign-in identity (Clerk user) for an `auth_id`. Must resolve if it is already gone. */
export type AuthUserDeleter = (authId: string) => Promise<void>;
/** Deletes stored image objects (R2) by key. Resolves with the keys that are confirmed deleted. */
export type ImageDeleter = (keys: string[]) => Promise<string[]>;

export type Logger = { error: (obj: unknown, msg?: string) => void; warn: (obj: unknown, msg?: string) => void };

/** Clerk deleter, loaded lazily so the dependency is only touched when a key is configured. */
function clerkDeleter(secretKey: string): AuthUserDeleter {
  return async (authId) => {
    const { createClerkClient } = await import('@clerk/backend');
    try {
      await createClerkClient({ secretKey }).users.deleteUser(authId);
    } catch (err) {
      // Already deleted (e.g. by an earlier DELETE /me) counts as success.
      if ((err as { status?: unknown }).status === 404) return;
      throw err;
    }
  };
}

let authUserDeleter: AuthUserDeleter | null = env.CLERK_SECRET_KEY ? clerkDeleter(env.CLERK_SECRET_KEY) : null;

/**
 * TODO(C4): replace with the R2 DeleteObjects call. Until then keys stay on the rows
 * (users.avatar_key, arguments.image_key) so the purge job can delete them later.
 */
let imageDeleter: ImageDeleter | null = null;

/** Test/bootstrap seam: swap the Clerk deleter (null = not configured). */
export function setAuthUserDeleter(fn: AuthUserDeleter | null) {
  authUserDeleter = fn;
}
export function getAuthUserDeleter() {
  return authUserDeleter;
}

/** C4 seam: plug in the R2 object delete (null = keep keys, log only). */
export function setImageDeleter(fn: ImageDeleter | null) {
  imageDeleter = fn;
}

/** Stable, unique, matches USERNAME_PATTERN (≤ 30 chars, [a-zA-Z0-9_]). */
export function deletedUsername(userId: string) {
  return `deleted_${userId.replace(/-/g, '').slice(0, 20)}`;
}

/**
 * Deletes image objects, then nulls only the keys the deleter confirmed.
 * No deleter configured, or it throws → keys stay so a later run can retry.
 */
export async function eraseImages(db: Db, userIds: string[], keys: string[], log: Logger): Promise<string[]> {
  if (keys.length === 0 || userIds.length === 0) return [];
  if (!imageDeleter) {
    log.warn({ userIds, imageKeys: keys }, 'image delete skipped: no image deleter wired (C4)');
    return [];
  }
  let deleted: string[];
  try {
    deleted = (await imageDeleter(keys)).filter((k) => keys.includes(k));
  } catch (err) {
    log.error({ err, userIds }, 'image delete failed; keys kept for retry');
    return [];
  }
  if (deleted.length === 0) return [];
  await db.transaction(async (tx) => {
    await tx
      .update(argumentsTable)
      .set({ imageKey: null, imageStatus: null })
      .where(and(inArray(argumentsTable.authorId, userIds), inArray(argumentsTable.imageKey, deleted)));
    await tx
      .update(users)
      .set({ avatarKey: null })
      .where(and(inArray(users.id, userIds), inArray(users.avatarKey, deleted)));
  });
  return deleted;
}

type SoftDeleteResult = { authId: string; imageKeys: string[] } | 'already-deleted' | 'missing';

/** One transaction: erase profile PII, hide images, drop private relations. Posts and votes stay. */
async function softDelete(db: Db, userId: string): Promise<SoftDeleteResult> {
  return db.transaction(async (tx) => {
    const [u] = await tx
      .select({ authId: users.authId, avatarKey: users.avatarKey, deletedAt: users.deletedAt })
      .from(users)
      .where(eq(users.id, userId))
      .for('update');
    if (!u) return 'missing';
    if (u.deletedAt) return 'already-deleted';

    // avatar_key is kept until the object is confirmed deleted (reads hide a deleted user's avatar).
    await tx
      .update(users)
      .set({
        deletedAt: new Date(),
        status: 'deleted',
        username: deletedUsername(userId),
        displayName: null,
        email: null,
        bio: null,
        showVotes: false,
      })
      .where(eq(users.id, userId));

    // Hide post images now; keys are kept until the object is deleted so R2 is never orphaned.
    const imgs = await tx
      .update(argumentsTable)
      .set({ imageStatus: 'hidden' })
      .where(and(eq(argumentsTable.authorId, userId), isNotNull(argumentsTable.imageKey)))
      .returning({ key: argumentsTable.imageKey });

    // A deleted user must not appear in anyone's block list, and their own blocks are moot.
    await tx.delete(blocks).where(or(eq(blocks.blockerId, userId), eq(blocks.blockedId, userId)));
    await tx.delete(notifications).where(eq(notifications.userId, userId));

    const imageKeys = imgs.map((r) => r.key).filter((k): k is string => k !== null);
    if (u.avatarKey) imageKeys.push(u.avatarKey);
    return { authId: u.authId, imageKeys };
  });
}

/**
 * DELETE /me. Idempotent: a second call is a no-op. Returns false if the user row doesn't exist.
 * External side effects (Clerk, R2) run after commit, best-effort, logged on failure;
 * the purge job retries both.
 */
export async function deleteAccount(db: Db, userId: string, log: Logger): Promise<boolean> {
  const res = await softDelete(db, userId);
  if (res === 'missing') return false;
  if (res === 'already-deleted') return true;

  if (authUserDeleter) {
    try {
      await authUserDeleter(res.authId);
    } catch (err) {
      log.error({ err, userId }, 'account delete: Clerk user delete failed (purge will retry)');
    }
  }
  try {
    await eraseImages(db, [userId], res.imageKeys, log);
  } catch (err) {
    log.error({ err, userId }, 'account delete: clearing image keys failed (purge will retry)');
  }
  return true;
}
