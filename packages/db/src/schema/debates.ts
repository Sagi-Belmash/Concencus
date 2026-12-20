import { sql } from 'drizzle-orm';
import {
  check,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  smallserial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { LIMITS } from '@consensus/shared';
import { sideEnum, users } from './users';

export const categories = pgTable('categories', {
  id: smallserial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
});

export const debates = pgTable(
  'debates',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    authorId: uuid('author_id').notNull().references(() => users.id),
    categoryId: smallint('category_id').references(() => categories.id),
    title: text('title').notNull(),
    description: text('description'),
    sideALabel: text('side_a_label').notNull(),
    sideBLabel: text('side_b_label').notNull(),
    status: text('status').notNull().default('open'),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    editedAt: timestamp('edited_at', { withTimezone: true }),
    votesA: integer('votes_a').notNull().default(0),
    votesB: integer('votes_b').notNull().default(0),
    changesToA: integer('changes_to_a').notNull().default(0),
    changesToB: integer('changes_to_b').notNull().default(0),
    argumentCount: integer('argument_count').notNull().default(0),
    hotScore: doublePrecision('hot_score').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('debates_status_chk', sql`${t.status} in ('open','closed','locked','removed')`),
    check('debates_labels_differ_chk', sql`lower(${t.sideALabel}) <> lower(${t.sideBLabel})`),
    check(
      'debates_lengths_chk',
      sql`char_length(${t.title}) between 1 and ${sql.raw(String(LIMITS.title))}
        and char_length(coalesce(${t.description}, '')) <= ${sql.raw(String(LIMITS.description))}
        and char_length(${t.sideALabel}) between 1 and ${sql.raw(String(LIMITS.sideLabel))}
        and char_length(${t.sideBLabel}) between 1 and ${sql.raw(String(LIMITS.sideLabel))}`,
    ),
    check(
      'debates_counters_chk',
      sql`${t.votesA} >= 0 and ${t.votesB} >= 0 and ${t.changesToA} >= 0 and ${t.changesToB} >= 0 and ${t.argumentCount} >= 0`,
    ),
    index('debates_hot_idx').on(t.hotScore.desc()),
    index('debates_created_idx').on(t.createdAt.desc()),
    index('debates_category_created_idx').on(t.categoryId, t.createdAt.desc()),
    index('debates_top_idx').on(sql`(${t.votesA} + ${t.votesB}) desc`),
    index('debates_author_created_idx').on(t.authorId, t.createdAt.desc()),
    index('debates_ends_at_idx').on(t.endsAt).where(sql`${t.status} = 'open' and ${t.endsAt} is not null`),
    index('debates_title_trgm_idx').using('gin', sql`${t.title} gin_trgm_ops`),
  ],
);

/** Source of truth for votes. One row per (user, debate); never deleted. */
export const stances = pgTable(
  'stances',
  {
    userId: uuid('user_id').notNull().references(() => users.id),
    debateId: uuid('debate_id').notNull().references(() => debates.id),
    side: sideEnum('side').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.debateId] }),
    index('stances_debate_idx').on(t.debateId),
    // C3's vote-burst job scans recent stances every 5 min.
    index('stances_created_at_idx').on(t.createdAt),
  ],
);

export type Category = typeof categories.$inferSelect;
export type Debate = typeof debates.$inferSelect;
export type NewDebate = typeof debates.$inferInsert;
export type Stance = typeof stances.$inferSelect;
