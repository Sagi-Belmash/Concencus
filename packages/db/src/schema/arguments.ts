import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { LIMITS, MAX_REPLY_DEPTH } from '@consensus/shared';
import { debates } from './debates';
import { sideEnum, users } from './users';

/** Arguments (depth 0, parent_id null) and replies (depth 1..3) share this table. */
export const argumentsTable = pgTable(
  'arguments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    debateId: uuid('debate_id').notNull().references(() => debates.id),
    authorId: uuid('author_id').notNull().references(() => users.id),
    authorSide: sideEnum('author_side').notNull(),
    parentId: uuid('parent_id').references((): AnyPgColumn => argumentsTable.id),
    /** Top-level argument of the thread. Null only on the top-level row itself (API exposes rootId = id). */
    rootId: uuid('root_id').references((): AnyPgColumn => argumentsTable.id),
    /** min(parent.depth + 1, 3) */
    depth: smallint('depth').notNull().default(0),
    body: text('body').notNull(),
    imageKey: text('image_key'),
    imageStatus: text('image_status'),
    helpfulCount: integer('helpful_count').notNull().default(0),
    persuadedCount: integer('persuaded_count').notNull().default(0),
    replyCount: integer('reply_count').notNull().default(0),
    status: text('status').notNull().default('visible'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    editedAt: timestamp('edited_at', { withTimezone: true }),
  },
  (t) => [
    check('arguments_depth_chk', sql`${t.depth} between 0 and ${sql.raw(String(MAX_REPLY_DEPTH))}`),
    check(
      'arguments_shape_chk',
      sql`(${t.parentId} is null and ${t.depth} = 0 and ${t.rootId} is null)
        or (${t.parentId} is not null and ${t.depth} > 0 and ${t.rootId} is not null)`,
    ),
    check('arguments_status_chk', sql`${t.status} in ('visible','hidden','deleted')`),
    check(
      'arguments_image_chk',
      sql`${t.imageStatus} is null or ${t.imageStatus} in ('pending','ok','hidden')`,
    ),
    check('arguments_body_chk', sql`char_length(${t.body}) between 1 and ${sql.raw(String(LIMITS.body))}`),
    check(
      'arguments_counters_chk',
      sql`${t.helpfulCount} >= 0 and ${t.persuadedCount} >= 0 and ${t.replyCount} >= 0`,
    ),
    index('arguments_side_idx').on(t.debateId, t.authorSide, t.parentId, t.helpfulCount.desc()),
    index('arguments_root_idx').on(t.rootId, t.createdAt),
    index('arguments_parent_idx').on(t.parentId, t.createdAt),
    index('arguments_author_idx').on(t.authorId, t.createdAt.desc()),
  ],
);

export const mindChanges = pgTable(
  'mind_changes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id),
    debateId: uuid('debate_id').notNull().references(() => debates.id),
    fromSide: sideEnum('from_side').notNull(),
    toSide: sideEnum('to_side').notNull(),
    creditedArgumentId: uuid('credited_argument_id')
      .notNull()
      .references(() => argumentsTable.id),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('mind_changes_sides_chk', sql`${t.fromSide} <> ${t.toSide}`),
    check('mind_changes_note_chk', sql`${t.note} is null or char_length(${t.note}) <= ${sql.raw(String(LIMITS.note))}`),
    uniqueIndex('mind_changes_user_credit_uq').on(t.userId, t.creditedArgumentId),
    index('mind_changes_cooldown_idx').on(t.userId, t.debateId, t.createdAt.desc()),
    index('mind_changes_debate_idx').on(t.debateId, t.createdAt.desc()),
  ],
);

export const reactions = pgTable(
  'reactions',
  {
    userId: uuid('user_id').notNull().references(() => users.id),
    argumentId: uuid('argument_id').notNull().references(() => argumentsTable.id),
    kind: text('kind').notNull().default('helpful'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.argumentId, t.kind] }),
    check('reactions_kind_chk', sql`${t.kind} in ('helpful')`),
    index('reactions_argument_idx').on(t.argumentId),
  ],
);

export type ArgumentRow = typeof argumentsTable.$inferSelect;
export type NewArgumentRow = typeof argumentsTable.$inferInsert;
export type MindChange = typeof mindChanges.$inferSelect;
export type Reaction = typeof reactions.$inferSelect;
