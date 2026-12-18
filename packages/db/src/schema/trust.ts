import { sql } from 'drizzle-orm';
import { check, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { debates } from './debates';
import { users } from './users';

export const blocks = pgTable(
  'blocks',
  {
    blockerId: uuid('blocker_id').notNull().references(() => users.id),
    blockedId: uuid('blocked_id').notNull().references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.blockerId, t.blockedId] }),
    check('blocks_not_self_chk', sql`${t.blockerId} <> ${t.blockedId}`),
  ],
);

export const reports = pgTable(
  'reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reporterId: uuid('reporter_id').notNull().references(() => users.id),
    targetType: text('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    reason: text('reason').notNull(),
    status: text('status').notNull().default('open'),
    resolvedBy: uuid('resolved_by').references(() => users.id),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('reports_target_chk', sql`${t.targetType} in ('debate','argument','reply','user')`),
    check('reports_status_chk', sql`${t.status} in ('open','actioned','dismissed')`),
    index('reports_queue_idx').on(t.status, t.createdAt),
    index('reports_target_idx').on(t.targetType, t.targetId),
  ],
);

/** Audit log of every moderator action. */
export const moderationActions = pgTable(
  'moderation_actions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    moderatorId: uuid('moderator_id').notNull().references(() => users.id),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    reason: text('reason').notNull(),
    reportId: uuid('report_id').references(() => reports.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'moderation_actions_action_chk',
      sql`${t.action} in ('hide','restore','lock','unlock','suspend','unsuspend','dismiss')`,
    ),
    check('moderation_actions_target_chk', sql`${t.targetType} in ('debate','argument','reply','user')`),
    index('moderation_actions_created_idx').on(t.createdAt.desc()),
  ],
);

/** v1.1: created now so no migration is needed later. */
export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id),
    type: text('type').notNull(),
    payload: jsonb('payload').notNull(),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('notifications_user_idx').on(t.userId, t.createdAt.desc())],
);

/** v1.1: hourly split history for the chart. */
export const voteSnapshots = pgTable(
  'vote_snapshots',
  {
    debateId: uuid('debate_id').notNull().references(() => debates.id),
    hour: timestamp('hour', { withTimezone: true }).notNull(),
    votesA: integer('votes_a').notNull(),
    votesB: integer('votes_b').notNull(),
  },
  (t) => [primaryKey({ columns: [t.debateId, t.hour] })],
);

export type Report = typeof reports.$inferSelect;
export type ModerationActionRow = typeof moderationActions.$inferSelect;
