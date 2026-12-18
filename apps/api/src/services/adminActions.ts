import { argumentsTable, debates, moderationActions, reports, users, type Db, type Tx } from '@consensus/db';
import { AppError, type AdminActionBody, type ModerationAction, type ReportTargetType } from '@consensus/shared';
import { and, eq, gt, inArray, sql } from 'drizzle-orm';
import type { AuthUser } from '../plugins/auth';
import { countsColumns } from './debateGuard';
import { publish } from './events';

/** Which actions make sense on which target. `dismiss` only resolves reports. */
const ALLOWED: Record<ModerationAction, readonly ReportTargetType[]> = {
  hide: ['debate', 'argument', 'reply'],
  restore: ['debate', 'argument', 'reply'],
  lock: ['debate'],
  unlock: ['debate'],
  suspend: ['user'],
  unsuspend: ['user'],
  dismiss: ['debate', 'argument', 'reply', 'user'],
};

/** Moderators and admins only; everyone else gets 403. */
export function assertModerator(user: AuthUser) {
  if (user.role !== 'moderator' && user.role !== 'admin') {
    throw new AppError('FORBIDDEN', 'Moderators only');
  }
}

const notAllowed = (msg: string) => new AppError('VALIDATION', msg);

/** Status a debate goes back to after hide/lock: open, or closed if its end date passed. */
const reopenedStatus = sql`case when ${debates.endsAt} is not null and ${debates.endsAt} <= now() then 'closed' else 'open' end`;

async function actOnDebate(tx: Tx, action: ModerationAction, id: string) {
  const [cur] = await tx.select({ status: debates.status }).from(debates).where(eq(debates.id, id));
  if (!cur) throw new AppError('NOT_FOUND', 'Debate not found');
  const from: Record<string, string[]> = {
    // Not from 'locked': 'removed' does not remember the lock, so restore would silently unlock.
    hide: ['open', 'closed'],
    restore: ['removed'],
    lock: ['open'],
    unlock: ['locked'],
  };
  const allowedFrom = from[action] ?? [];
  const next = action === 'hide' ? sql`'removed'` : action === 'lock' ? sql`'locked'` : reopenedStatus;
  const [row] = await tx
    .update(debates)
    .set({ status: next })
    .where(and(eq(debates.id, id), inArray(debates.status, allowedFrom)))
    .returning({ id: debates.id });
  if (!row) throw notAllowed(`Cannot ${action} a debate that is ${cur.status}`);
}

/** A hidden post's image is hidden too. Posts without an image keep image_status null. */
const hiddenImage = sql`case when ${argumentsTable.imageKey} is not null then 'hidden' else ${argumentsTable.imageStatus} end`;

/**
 * Restore shows the image again, except when the author deleted their account: account.ts
 * (softDelete) hides those images for its own reason, and only then (users.deleted_at set).
 */
const restoredImage = sql`case when ${argumentsTable.imageKey} is not null and exists (
  select 1 from ${users} where ${users.id} = ${argumentsTable.authorId} and ${users.deletedAt} is null
) then 'ok' else ${argumentsTable.imageStatus} end`;

/**
 * Hide/restore a post. argument_count and the parent's reply_count count visible posts only,
 * so they move with it. Lock order debates → arguments, same as posting.
 */
async function actOnPost(tx: Tx, action: ModerationAction, type: ReportTargetType, id: string) {
  const depth = type === 'argument' ? eq(argumentsTable.depth, 0) : gt(argumentsTable.depth, 0);
  const [post] = await tx
    .select({ debateId: argumentsTable.debateId, parentId: argumentsTable.parentId, status: argumentsTable.status })
    .from(argumentsTable)
    .where(and(eq(argumentsTable.id, id), depth));
  if (!post) throw new AppError('NOT_FOUND', `${type === 'argument' ? 'Argument' : 'Reply'} not found`);

  const hide = action === 'hide';
  const delta = hide ? sql`- 1` : sql`+ 1`;
  await tx
    .update(debates)
    .set({ argumentCount: sql`${debates.argumentCount} ${delta}` })
    .where(eq(debates.id, post.debateId));
  const [row] = await tx
    .update(argumentsTable)
    .set({ status: hide ? 'hidden' : 'visible', imageStatus: hide ? hiddenImage : restoredImage })
    .where(and(eq(argumentsTable.id, id), eq(argumentsTable.status, hide ? 'visible' : 'hidden')))
    .returning({ id: argumentsTable.id });
  if (!row) throw notAllowed(`Cannot ${action} a post that is ${post.status}`);
  if (post.parentId) {
    await tx
      .update(argumentsTable)
      .set({ replyCount: sql`${argumentsTable.replyCount} ${delta}` })
      .where(eq(argumentsTable.id, post.parentId));
  }
  return post.debateId;
}

async function actOnUser(tx: Tx, mod: AuthUser, action: ModerationAction, id: string) {
  if (id === mod.id) throw notAllowed('You cannot suspend yourself');
  const [target] = await tx.select({ role: users.role, status: users.status }).from(users).where(eq(users.id, id));
  if (!target) throw new AppError('NOT_FOUND', 'User not found');
  if (target.role === 'admin' || (target.role === 'moderator' && mod.role !== 'admin')) {
    throw new AppError('FORBIDDEN', 'Only an admin can suspend moderators; admins cannot be suspended');
  }
  const suspend = action === 'suspend';
  const [row] = await tx
    .update(users)
    .set({ status: suspend ? 'suspended' : 'active' })
    .where(and(eq(users.id, id), eq(users.status, suspend ? 'active' : 'suspended')))
    .returning({ id: users.id });
  if (!row) throw notAllowed(`Cannot ${action} a user who is ${target.status}`);
}

/** Resolves every open report on the target (the queue groups them), after checking reportId fits. */
async function resolveReports(tx: Tx, mod: AuthUser, body: AdminActionBody) {
  const { reportId, targetType, targetId, action } = body;
  if (!reportId) {
    if (action === 'dismiss') throw notAllowed('Dismiss needs a reportId');
    return;
  }
  const [rep] = await tx
    .select({ targetType: reports.targetType, targetId: reports.targetId })
    .from(reports)
    .where(eq(reports.id, reportId));
  if (!rep) throw new AppError('NOT_FOUND', 'Report not found');
  if (rep.targetType !== targetType || rep.targetId !== targetId) {
    throw notAllowed('That report is about something else');
  }
  const resolved = await tx
    .update(reports)
    .set({ status: action === 'dismiss' ? 'dismissed' : 'actioned', resolvedBy: mod.id, resolvedAt: new Date() })
    .where(and(eq(reports.targetType, targetType), eq(reports.targetId, targetId), eq(reports.status, 'open')))
    .returning({ id: reports.id });
  // Dismiss changes nothing but reports, so nothing resolved = a no-op (rolls back, not logged).
  // Other actions already made a real change to the target, so resolved reports are fine there.
  if (action === 'dismiss' && resolved.length === 0) throw notAllowed('Those reports are already resolved');
}

/**
 * POST /admin/actions. One transaction: change the target, resolve reports, log the action.
 * A no-op (e.g. hiding something already hidden) is refused, so every log row is a real change.
 */
export async function applyAdminAction(db: Db, mod: AuthUser, body: AdminActionBody): Promise<{ id: string }> {
  assertModerator(mod);
  const { action, targetType, targetId, reason, reportId } = body;
  if (!ALLOWED[action].includes(targetType)) throw notAllowed(`Cannot ${action} a ${targetType}`);

  const { id, debateId } = await db.transaction(async (tx) => {
    let debateId: string | null = null;
    if (action !== 'dismiss') {
      if (targetType === 'debate') await actOnDebate(tx, action, targetId);
      else if (targetType === 'user') await actOnUser(tx, mod, action, targetId);
      else debateId = await actOnPost(tx, action, targetType, targetId);
    }
    await resolveReports(tx, mod, body);
    const [log] = await tx
      .insert(moderationActions)
      .values({ moderatorId: mod.id, action, targetType, targetId, reason, reportId: reportId ?? null })
      .returning({ id: moderationActions.id });
    if (!log) throw new Error('moderation action: insert returned no row');
    return { id: log.id, debateId };
  });

  if (debateId) {
    const [counts] = await db.select(countsColumns).from(debates).where(eq(debates.id, debateId));
    if (counts) await publish(debateId, { type: 'counts.updated', debateId, counts });
  }
  return { id };
}
