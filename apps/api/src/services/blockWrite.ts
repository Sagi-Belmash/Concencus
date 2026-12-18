import { blocks, users, type Db } from '@consensus/db';
import { AppError, type BlockResponse } from '@consensus/shared';
import { and, eq, isNull, ne } from 'drizzle-orm';

/**
 * PUT/DELETE /blocks/:userId. Both are idempotent.
 * Hiding blocked users from reads is A3's job (services/blocks.ts + read queries).
 */
export async function setBlock(
  db: Db,
  input: { blockerId: string; blockedId: string; on: boolean },
): Promise<BlockResponse> {
  const { blockerId, blockedId, on } = input;
  if (blockerId === blockedId) throw new AppError('VALIDATION', 'You cannot block yourself');

  if (on) {
    // Deleted accounts can't be blocked: account deletion clears every block involving them.
    const [target] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.id, blockedId), isNull(users.deletedAt), ne(users.status, 'deleted')));
    if (!target) throw new AppError('NOT_FOUND', 'User not found');
    await db.insert(blocks).values({ blockerId, blockedId }).onConflictDoNothing();
  } else {
    await db.delete(blocks).where(and(eq(blocks.blockerId, blockerId), eq(blocks.blockedId, blockedId)));
  }
  return { userId: blockedId, blocked: on };
}
