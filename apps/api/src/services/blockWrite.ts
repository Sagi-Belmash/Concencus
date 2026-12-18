import { blocks, users, type Db } from '@consensus/db';
import { AppError, type BlockResponse } from '@consensus/shared';
import { and, eq } from 'drizzle-orm';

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
    // Deleted accounts can still be blocked: their old posts stay visible as "Deleted user".
    const [target] = await db.select({ id: users.id }).from(users).where(eq(users.id, blockedId));
    if (!target) throw new AppError('NOT_FOUND', 'User not found');
    await db.insert(blocks).values({ blockerId, blockedId }).onConflictDoNothing();
  } else {
    await db.delete(blocks).where(and(eq(blocks.blockerId, blockerId), eq(blocks.blockedId, blockedId)));
  }
  return { userId: blockedId, blocked: on };
}
