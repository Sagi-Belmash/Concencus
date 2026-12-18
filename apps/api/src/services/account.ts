import { argumentsTable, blocks, notifications, users, type Db } from '@consensus/db';
import { and, eq, isNotNull, or } from 'drizzle-orm';

/** Removes the sign-in identity (Clerk user) for an `auth_id`. */
export type AuthUserDeleter = (authId: string) => Promise<void>;
/** Deletes stored image objects (R2) by key. */
export type ImageDeleter = (keys: string[]) => Promise<void>;

type Logger = { error: (obj: unknown, msg?: string) => void; warn: (obj: unknown, msg?: string) => void };

/** Clerk deleter, loaded lazily so the dependency is only touched when a key is configured. */
function clerkDeleter(secretKey: string): AuthUserDeleter {
  return async (authId) => {
    const { createClerkClient } = await import('@clerk/backend');
    await createClerkClient({ secretKey }).users.deleteUser(authId);
  };
}

let authUserDeleter: AuthUserDeleter | null = process.env.CLERK_SECRET_KEY
  ? clerkDeleter(process.env.CLERK_SECRET_KEY)
  : null;

/**
 * TODO(C4): replace with the R2 DeleteObjects call. Until then the keys are only logged;
 * they stay on the rows (avatar excepted) until the purge job, so a sweep can still find them.
 */
let imageDeleter: ImageDeleter | null = null;

/** Test/bootstrap seam: swap the Clerk deleter (null = skip). */
export function setAuthUserDeleter(fn: AuthUserDeleter | null) {
  authUserDeleter = fn;
}

/** C4 seam: plug in the R2 object delete (null = log only). */
export function setImageDeleter(fn: ImageDeleter | null) {
  imageDeleter = fn;
}

/** Stable, unique, matches USERNAME_PATTERN (≤ 30 chars, [a-zA-Z0-9_]). */
export function deletedUsername(userId: string) {
  return `deleted_${userId.replace(/-/g, '').slice(0, 20)}`;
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

    await tx
      .update(users)
      .set({
        deletedAt: new Date(),
        status: 'deleted',
        username: deletedUsername(userId),
        displayName: null,
        email: null,
        bio: null,
        avatarKey: null,
        showVotes: false,
      })
      .where(eq(users.id, userId));

    // Hide post images now; keys are kept until the purge so R2 objects are never orphaned.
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
 * External side effects (Clerk, R2) run after commit, best-effort, logged on failure.
 */
export async function deleteAccount(db: Db, userId: string, log: Logger): Promise<boolean> {
  const res = await softDelete(db, userId);
  if (res === 'missing') return false;
  if (res === 'already-deleted') return true;

  if (authUserDeleter) {
    try {
      await authUserDeleter(res.authId);
    } catch (err) {
      log.error({ err, userId }, 'account delete: Clerk user delete failed');
    }
  }
  if (res.imageKeys.length > 0) {
    if (imageDeleter) {
      try {
        await imageDeleter(res.imageKeys);
      } catch (err) {
        log.error({ err, userId }, 'account delete: image delete failed');
      }
    } else {
      log.warn({ userId, imageKeys: res.imageKeys }, 'account delete: no image deleter wired (C4)');
    }
  }
  return true;
}
