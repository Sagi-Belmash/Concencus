import { argumentsTable, debates, reports, users, type Db } from '@consensus/db';
import { AppError, type ReportBody, type ReportTargetType } from '@consensus/shared';
import { and, eq, gt, isNull, ne, sql } from 'drizzle-orm';

/** True if the target exists and is still something a user could see and report. */
async function targetExists(db: Db, type: ReportTargetType, id: string): Promise<boolean> {
  if (type === 'debate') {
    const [row] = await db
      .select({ id: debates.id })
      .from(debates)
      .where(and(eq(debates.id, id), ne(debates.status, 'removed')));
    return Boolean(row);
  }
  if (type === 'user') {
    const [row] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.id, id), ne(users.status, 'deleted'), isNull(users.deletedAt)));
    return Boolean(row);
  }
  // argument = depth 0, reply = depth 1–3. Both live in the arguments table.
  const depth = type === 'argument' ? eq(argumentsTable.depth, 0) : gt(argumentsTable.depth, 0);
  const [row] = await db
    .select({ id: argumentsTable.id })
    .from(argumentsTable)
    .where(and(eq(argumentsTable.id, id), ne(argumentsTable.status, 'deleted'), depth));
  return Boolean(row);
}

/**
 * POST /reports. One open report per reporter per target: reporting again returns the same id.
 * Moderators see reports grouped per target in the admin queue.
 */
export async function createReport(db: Db, reporterId: string, body: ReportBody): Promise<{ id: string }> {
  const { targetType, targetId, reason } = body;
  if (targetType === 'user' && targetId === reporterId) {
    throw new AppError('VALIDATION', 'You cannot report yourself');
  }
  if (!(await targetExists(db, targetType, targetId))) {
    throw new AppError('NOT_FOUND', 'Nothing to report here');
  }

  return db.transaction(async (tx) => {
    // Serialize the same reporter+target so a double tap or retry can't pass the check twice and insert twice.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`${reporterId}:${targetType}:${targetId}`}, 0))`);

    const [existing] = await tx
      .select({ id: reports.id })
      .from(reports)
      .where(
        and(
          eq(reports.reporterId, reporterId),
          eq(reports.targetType, targetType),
          eq(reports.targetId, targetId),
          eq(reports.status, 'open'),
        ),
      )
      .limit(1);
    if (existing) return existing;

    const [row] = await tx
      .insert(reports)
      .values({ reporterId, targetType, targetId, reason })
      .returning({ id: reports.id });
    if (!row) throw new Error('report: insert returned no row');
    return row;
  });
}
