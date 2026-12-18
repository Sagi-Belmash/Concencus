import { sql } from 'drizzle-orm';
import { boolean, check, customType, integer, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { SIDES } from '@consensus/shared';

/** Case-insensitive text (extension `citext`, created in migration 0000). */
export const citext = customType<{ data: string }>({ dataType: () => 'citext' });

export const sideEnum = pgEnum('side', SIDES);

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    authId: text('auth_id').notNull().unique(), // Clerk user id
    username: citext('username').notNull().unique(),
    displayName: text('display_name'),
    email: citext('email'), // erased on account deletion
    avatarKey: text('avatar_key'), // R2 key; API builds avatarUrl
    bio: text('bio'),
    role: text('role').notNull().default('user'),
    status: text('status').notNull().default('active'),
    showVotes: boolean('show_votes').notNull().default(false),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    mindsChanged: integer('minds_changed').notNull().default(0),
    persuadedCount: integer('persuaded_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('users_role_chk', sql`${t.role} in ('user','moderator','admin')`),
    check('users_status_chk', sql`${t.status} in ('active','suspended','deleted')`),
    check('users_counters_chk', sql`${t.mindsChanged} >= 0 and ${t.persuadedCount} >= 0`),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
