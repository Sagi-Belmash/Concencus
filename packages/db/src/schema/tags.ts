import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, primaryKey, serial, timestamp, uuid } from 'drizzle-orm/pg-core';
import { LIMITS } from '@consensus/shared';
import { debates } from './debates';
import { citext } from './users';

/**
 * User hashtags. `name` is stored normalised (lowercase, NFC, no `#`, see `tagSchema`);
 * citext makes the unique index case-insensitive as a backstop. Unused tags are kept.
 */
export const tags = pgTable(
  'tags',
  {
    id: serial('id').primaryKey(),
    name: citext('name').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check('tags_name_length_chk', sql`char_length(${t.name}) between 2 and ${sql.raw(String(LIMITS.tag))}`)],
);

/** Which debate has which tag. Max MAX_TAGS_PER_DEBATE per debate (checked by the API). */
export const debateTags = pgTable(
  'debate_tags',
  {
    debateId: uuid('debate_id').notNull().references(() => debates.id),
    tagId: integer('tag_id').notNull().references(() => tags.id),
  },
  (t) => [
    primaryKey({ columns: [t.debateId, t.tagId] }),
    index('debate_tags_tag_debate_idx').on(t.tagId, t.debateId),
  ],
);

export type Tag = typeof tags.$inferSelect;
export type DebateTag = typeof debateTags.$inferSelect;
