import { AppError } from '@consensus/shared';
import { userImagePrefix } from './uploads';

/**
 * Upload keys from POST /uploads (C4) are `userImagePrefix(userId)` + `<uuid>.<ext>`.
 * After the prefix: one plain file name, no slashes or `..` (a URL would resolve those).
 */
const FILE_NAME = /^[A-Za-z0-9-]+\.[A-Za-z0-9]+$/;

/** A user may only attach images they uploaded themselves (posts and avatars). */
export function assertOwnImage(userId: string, key: string | null | undefined) {
  if (key === null || key === undefined) return;
  const prefix = userImagePrefix(userId);
  if (!key.startsWith(prefix) || !FILE_NAME.test(key.slice(prefix.length))) {
    throw new AppError('VALIDATION', 'Invalid image');
  }
}
