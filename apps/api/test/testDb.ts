import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  argumentsTable,
  createDb,
  debates,
  type Db,
  users,
} from '@consensus/db';
import type { Side } from '@consensus/shared';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { eq, sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { castStance } from '../src/services/vote';

const migrationsFolder = fileURLToPath(new URL('../../../packages/db/migrations', import.meta.url));

export type TestDb = { db: Db; url: string; stop: () => Promise<void> };

/** Fresh Postgres 17 in Docker, migrated. One per test file. */
export async function startTestDb(): Promise<TestDb> {
  const container: StartedPostgreSqlContainer = await new PostgreSqlContainer('postgres:17').start();
  const url = container.getConnectionUri();
  const { db, client } = createDb(url, { max: 20 });
  await migrate(db, { migrationsFolder });
  return {
    db,
    url,
    stop: async () => {
      await client.end({ timeout: 5 });
      await container.stop();
    },
  };
}

export async function makeUser(db: Db): Promise<string> {
  const tag = randomUUID().replace(/-/g, '').slice(0, 12);
  const [u] = await db
    .insert(users)
    .values({ authId: `test_${tag}`, username: `u_${tag}` })
    .returning({ id: users.id });
  return u!.id;
}

export async function makeDebate(
  db: Db,
  authorId: string,
  opts: { status?: string; endsAt?: Date } = {},
): Promise<string> {
  const [d] = await db
    .insert(debates)
    .values({
      authorId,
      title: `Debate ${randomUUID()}`,
      sideALabel: 'Yes',
      sideBLabel: 'No',
      status: opts.status ?? 'open',
      endsAt: opts.endsAt ?? null,
    })
    .returning({ id: debates.id });
  return d!.id;
}

/** Posts a top-level argument and keeps argument_count in step (like A3's service will). */
export async function makeArgument(
  db: Db,
  input: { debateId: string; authorId: string; side: Side; status?: string },
): Promise<string> {
  const status = input.status ?? 'visible';
  const [a] = await db
    .insert(argumentsTable)
    .values({ debateId: input.debateId, authorId: input.authorId, authorSide: input.side, body: 'A point', status })
    .returning({ id: argumentsTable.id });
  if (status === 'visible') {
    await db
      .update(debates)
      .set({ argumentCount: sql`${debates.argumentCount} + 1` })
      .where(eq(debates.id, input.debateId));
  }
  return a!.id;
}

/** A user who already voted `side`. */
export async function makeVoter(db: Db, debateId: string, side: Side): Promise<string> {
  const id = await makeUser(db);
  await castStance(db, { userId: id, debateId, side });
  return id;
}

/** Move a user's mind changes in this debate into the past (to test the cooldown). */
export async function ageMindChanges(db: Db, userId: string, hours: number) {
  await db.execute(
    sql`update mind_changes set created_at = created_at - make_interval(hours => ${hours}) where user_id = ${userId}`,
  );
}

/** A depth-1 reply under `parentId`; keeps reply_count + argument_count in step. */
export async function makeReply(
  db: Db,
  input: { debateId: string; parentId: string; authorId: string; side: Side },
): Promise<string> {
  const [r] = await db
    .insert(argumentsTable)
    .values({
      debateId: input.debateId,
      authorId: input.authorId,
      authorSide: input.side,
      parentId: input.parentId,
      rootId: input.parentId,
      depth: 1,
      body: 'A reply',
    })
    .returning({ id: argumentsTable.id });
  await db
    .update(argumentsTable)
    .set({ replyCount: sql`${argumentsTable.replyCount} + 1` })
    .where(eq(argumentsTable.id, input.parentId));
  await db
    .update(debates)
    .set({ argumentCount: sql`${debates.argumentCount} + 1` })
    .where(eq(debates.id, input.debateId));
  return r!.id;
}
