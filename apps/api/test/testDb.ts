import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  argumentsTable,
  blocks,
  categories,
  createDb,
  debates,
  type Db,
  users,
} from '@consensus/db';
import { MIND_CHANGE_COOLDOWN_MS, type Side } from '@consensus/shared';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { eq, sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { castStance } from '../src/services/vote';

/** Starting Docker + Postgres can be slow on a cold machine. */
export const CONTAINER_START_TIMEOUT_MS = 180_000;
/** Budget for tests that fire many transactions at once. */
export const CONCURRENCY_TEST_TIMEOUT_MS = 120_000;
/** Allowed gap between the DB clock and the test's clock. */
export const CLOCK_TOLERANCE_MS = 60_000;
/** More connections than prod (10) so concurrency tests really overlap. */
const TEST_POOL_SIZE = 20;
/** How far past the cooldown expireCooldown() moves rows. */
const COOLDOWN_MARGIN_MS = 60 * 60 * 1000;

const migrationsFolder = fileURLToPath(new URL('../../../packages/db/migrations', import.meta.url));

export type TestDb = { db: Db; url: string; stop: () => Promise<void> };

/** Fresh Postgres 17 in Docker, migrated. One per test file. */
export async function startTestDb(): Promise<TestDb> {
  const container: StartedPostgreSqlContainer = await new PostgreSqlContainer('postgres:17').start();
  const url = container.getConnectionUri();
  const { db, client } = createDb(url, { max: TEST_POOL_SIZE });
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

/** Random suffix; keeps `u_<tag>` inside the username length limit. */
const USERNAME_TAG_LENGTH = 12;

export async function makeUser(db: Db): Promise<string> {
  const tag = randomUUID().replace(/-/g, '').slice(0, USERNAME_TAG_LENGTH);
  const [u] = await db
    .insert(users)
    .values({ authId: `test_${tag}`, username: `u_${tag}` })
    .returning({ id: users.id });
  return u!.id;
}

export async function makeDebate(
  db: Db,
  authorId: string,
  opts: { status?: string; endsAt?: Date; categoryId?: number; title?: string } = {},
): Promise<string> {
  const [d] = await db
    .insert(debates)
    .values({
      authorId,
      title: opts.title ?? `Debate ${randomUUID()}`,
      categoryId: opts.categoryId ?? null,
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

/** Push a user's mind changes back past the cooldown, so the next one is allowed. */
export async function expireCooldown(db: Db, userId: string) {
  const ms = MIND_CHANGE_COOLDOWN_MS + COOLDOWN_MARGIN_MS;
  await db.execute(
    sql`update mind_changes set created_at = created_at - make_interval(secs => ${ms / 1000}) where user_id = ${userId}`,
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

/** `blockerId` blocks `blockedId`. */
export async function makeBlock(db: Db, blockerId: string, blockedId: string) {
  await db.insert(blocks).values({ blockerId, blockedId });
}

/** A fresh category. Filter the feed by its slug to see only one test's debates. */
export async function makeCategory(db: Db): Promise<{ id: number; slug: string }> {
  const slug = `c-${randomUUID().slice(0, 8)}`;
  const [c] = await db
    .insert(categories)
    .values({ slug, name: `Category ${slug}` })
    .returning({ id: categories.id, slug: categories.slug });
  return c!;
}
