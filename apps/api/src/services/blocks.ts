import { blocks, type Tx } from '@consensus/db';
import { AppError } from '@consensus/shared';
import { and, eq, or } from 'drizzle-orm';

/** Refuses with BLOCKED if either user has blocked the other. Read-only, takes no locks. */
export async function assertNotBlocked(tx: Tx, userId: string, otherUserId: string) {
  const [row] = await tx
    .select({ blockerId: blocks.blockerId })
    .from(blocks)
    .where(
      or(
        and(eq(blocks.blockerId, userId), eq(blocks.blockedId, otherUserId)),
        and(eq(blocks.blockerId, otherUserId), eq(blocks.blockedId, userId)),
      ),
    )
    .limit(1);
  if (row) throw new AppError('BLOCKED', 'You cannot interact with this user.');
}
