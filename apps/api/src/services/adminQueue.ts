import { moderationActions, users, type Db } from '@consensus/db';
import {
  moderationActionSchema,
  reportTargetTypeSchema,
  type AdminAction,
  type AdminActionsPage,
  type AdminReport,
  type AdminReportsPage,
  type ReportStatus,
  type ReportTargetType,
} from '@consensus/shared';
import { eq, sql } from 'drizzle-orm';
import { afterCursor, decodeCursor, keysetOrder, pageLimit, sortKeyText, toPage, type Keyset } from './cursor';
import { toUserRef, userRefColumns } from './userRef';

/** Longest preview of a post body shown in the queue. */
const PREVIEW_CHARS = 200;

type QueueRow = {
  id: string;
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  status: ReportStatus;
  created_at: string;
  report_count: number;
  sort_key: string;
  preview: string | null;
  target_status: string | null;
  r_id: string;
  r_username: string;
  r_display_name: string | null;
  r_avatar_key: string | null;
  r_status: string;
  r_deleted_at: string | null;
};

/**
 * GET /admin/reports: one item per target (its newest report), most-reported first.
 * Cursor sorts on "report_count padded + newest time", so ties page stably.
 */
export async function listReportQueue(
  db: Db,
  q: { status: ReportStatus; cursor?: string | undefined; limit?: number | undefined },
): Promise<AdminReportsPage> {
  const limit = pageLimit(q.limit);
  const cursor = decodeCursor(q.cursor);
  const after = cursor ? sql`and (g.sort_key, g.id) < (${cursor.v}, ${cursor.id}::uuid)` : sql``;
  const rows = await db.execute<QueueRow>(sql`
    with g as (
      select distinct on (r.target_type, r.target_id)
        r.id, r.target_type, r.target_id, r.reason, r.status, r.reporter_id, r.created_at,
        count(*) over (partition by r.target_type, r.target_id)::int as report_count
      from reports r
      where r.status = ${q.status}
      order by r.target_type, r.target_id, r.created_at desc
    ), s as (
      select g.*, lpad(g.report_count::text, 10, '0') || '|' || to_char(g.created_at at time zone 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US') as sort_key
      from g
    )
    select g.id, g.target_type, g.target_id, g.reason, g.status, g.report_count, g.sort_key,
      to_char(g.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as created_at,
      case g.target_type
        when 'debate' then (select d.title from debates d where d.id = g.target_id)
        when 'user' then (select u.username from users u where u.id = g.target_id)
        else (select left(a.body, ${PREVIEW_CHARS}) from arguments a where a.id = g.target_id)
      end as preview,
      case g.target_type
        when 'debate' then (select d.status from debates d where d.id = g.target_id)
        when 'user' then (select u.status from users u where u.id = g.target_id)
        else (select a.status from arguments a where a.id = g.target_id)
      end as target_status,
      ru.id as r_id, ru.username as r_username, ru.display_name as r_display_name,
      ru.avatar_key as r_avatar_key, ru.status as r_status, ru.deleted_at as r_deleted_at
    from s g
    join users ru on ru.id = g.reporter_id
    where true ${after}
    order by g.sort_key desc, g.id desc
    limit ${limit + 1}
  `);
  const page = [...rows].map((r) => ({ ...r, sortKey: r.sort_key }));
  return toPage(page, limit, toAdminReport);
}

function toAdminReport(r: QueueRow): AdminReport {
  return {
    id: r.id,
    targetType: r.target_type,
    targetId: r.target_id,
    targetPreview: r.preview ?? '(gone)',
    targetStatus: r.target_status ?? 'gone',
    reason: r.reason,
    reporter: toUserRef({
      authorId: r.r_id,
      authorUsername: r.r_username,
      authorDisplayName: r.r_display_name,
      authorAvatarKey: r.r_avatar_key,
      authorStatus: r.r_status,
      authorDeletedAt: r.r_deleted_at ? new Date(r.r_deleted_at) : null,
    }),
    reportCount: r.report_count,
    status: r.status,
    createdAt: r.created_at,
  };
}

const actionsKeyset: Keyset = { expr: sql`${moderationActions.createdAt}`, type: 'timestamptz', dir: 'desc' };

/** GET /admin/actions: audit log, newest first. */
export async function listAdminActions(
  db: Db,
  q: { cursor?: string | undefined; limit?: number | undefined },
): Promise<AdminActionsPage> {
  const limit = pageLimit(q.limit);
  const rows = await db
    .select({
      id: moderationActions.id,
      action: moderationActions.action,
      targetType: moderationActions.targetType,
      targetId: moderationActions.targetId,
      reason: moderationActions.reason,
      createdAt: moderationActions.createdAt,
      sortKey: sortKeyText(actionsKeyset),
      ...userRefColumns,
    })
    .from(moderationActions)
    .innerJoin(users, eq(users.id, moderationActions.moderatorId))
    .where(afterCursor(actionsKeyset, moderationActions.id, decodeCursor(q.cursor)))
    .orderBy(...keysetOrder(actionsKeyset, moderationActions.id))
    .limit(limit + 1);
  return toPage(rows, limit, (r): AdminAction => ({
    id: r.id,
    moderator: toUserRef(r),
    action: moderationActionSchema.parse(r.action),
    targetType: reportTargetTypeSchema.parse(r.targetType),
    targetId: r.targetId,
    reason: r.reason,
    createdAt: r.createdAt.toISOString(),
  }));
}
