import { users } from '@consensus/db';
import { DELETED_USER_LABEL, type UserRef } from '@consensus/shared';
import { env } from '../env';

/** Public R2 URL for a stored key, or null when there is no key or no public bucket configured. */
export function publicUrl(key: string | null): string | null {
  if (!key || !env.R2_PUBLIC_URL) return null;
  return `${env.R2_PUBLIC_URL.replace(/\/+$/, '')}/${key.replace(/^\/+/, '')}`;
}

/** Columns needed to build a UserRef. Spread into a select with `users` joined. */
export const userRefColumns = {
  authorId: users.id,
  authorUsername: users.username,
  authorDisplayName: users.displayName,
  authorAvatarKey: users.avatarKey,
  authorStatus: users.status,
  authorDeletedAt: users.deletedAt,
};

type UserRefRow = {
  authorId: string;
  authorUsername: string;
  authorDisplayName: string | null;
  authorAvatarKey: string | null;
  authorStatus: string;
  authorDeletedAt: Date | null;
};

export const isDeletedUser = (u: { status: string; deletedAt: Date | null }) =>
  u.status === 'deleted' || u.deletedAt !== null;

/** §2.18: a deleted account shows as "Deleted user" with no id, name or avatar. */
export function toUserRef(row: UserRefRow): UserRef {
  if (isDeletedUser({ status: row.authorStatus, deletedAt: row.authorDeletedAt })) {
    return { id: null, username: null, displayName: DELETED_USER_LABEL, avatarUrl: null };
  }
  return {
    id: row.authorId,
    username: row.authorUsername,
    displayName: row.authorDisplayName ?? row.authorUsername,
    avatarUrl: publicUrl(row.authorAvatarKey),
  };
}
