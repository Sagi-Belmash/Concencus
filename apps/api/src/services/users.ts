import { argumentsTable, blocks, debates, stances, users, type Db, type Tx } from '@consensus/db';
import {
  AppError,
  computeBadges,
  type BlockedUser,
  type Me,
  type PatchMeBody,
  type ProfileVote,
  type PublicProfile,
  type UserStats,
} from '@consensus/shared';
import { and, desc, eq, gt, isNull, ne, sql } from 'drizzle-orm';
import { assertOwnImage } from './imageKeys';
import { isDeletedUser, publicUrl } from './userRef';

/** Longest vote list a profile returns (newest first). */
const MAX_PROFILE_VOTES = 100;
/** Postgres SQLSTATE for unique_violation. */
const PG_UNIQUE_VIOLATION = '23505';

type UserRow = typeof users.$inferSelect;

async function loadUser(db: Db | Tx, where: ReturnType<typeof eq>): Promise<UserRow> {
  const [u] = await db.select().from(users).where(where);
  if (!u || isDeletedUser(u)) throw new AppError('NOT_FOUND', 'User not found');
  return u;
}

const count = sql<number>`count(*)::int`;

/** Profile numbers + §2.16 badges. Removed debates and hidden posts don't count. */
async function statsOf(db: Db | Tx, u: UserRow): Promise<{ stats: UserStats; badges: Me['badges'] }> {
  const [started] = await db
    .select({ n: count, maxVotes: sql<number>`coalesce(max(${debates.votesA} + ${debates.votesB}), 0)::int` })
    .from(debates)
    .where(and(eq(debates.authorId, u.id), ne(debates.status, 'removed')));
  const [posted] = await db
    .select({ n: count })
    .from(argumentsTable)
    .where(
      and(eq(argumentsTable.authorId, u.id), isNull(argumentsTable.parentId), eq(argumentsTable.status, 'visible')),
    );
  const stats = {
    debatesStarted: started?.n ?? 0,
    argumentsPosted: posted?.n ?? 0,
    persuadedCount: u.persuadedCount,
    mindsChanged: u.mindsChanged,
  };
  const badges = computeBadges({
    mindsChanged: u.mindsChanged,
    persuadedCount: u.persuadedCount,
    maxDebateVotes: started?.maxVotes ?? 0,
  });
  return { stats, badges };
}

async function votesOf(db: Db | Tx, userId: string): Promise<ProfileVote[]> {
  const rows = await db
    .select({
      debateId: debates.id,
      debateTitle: debates.title,
      side: stances.side,
      sideALabel: debates.sideALabel,
      sideBLabel: debates.sideBLabel,
    })
    .from(stances)
    .innerJoin(debates, eq(debates.id, stances.debateId))
    .where(and(eq(stances.userId, userId), ne(debates.status, 'removed')))
    .orderBy(desc(stances.updatedAt), debates.id)
    .limit(MAX_PROFILE_VOTES);
  return rows.map((r) => ({
    debateId: r.debateId,
    debateTitle: r.debateTitle,
    side: r.side,
    sideLabel: r.side === 'A' ? r.sideALabel : r.sideBLabel,
  }));
}

async function blockedUsersOf(db: Db | Tx, userId: string): Promise<BlockedUser[]> {
  const rows = await db
    .select({ id: users.id, username: users.username, displayName: users.displayName, avatarKey: users.avatarKey })
    .from(blocks)
    .innerJoin(users, eq(users.id, blocks.blockedId))
    .where(and(eq(blocks.blockerId, userId), ne(users.status, 'deleted'), isNull(users.deletedAt)))
    .orderBy(desc(blocks.createdAt));
  return rows.map((r) => ({
    id: r.id,
    username: r.username,
    displayName: r.displayName ?? r.username,
    avatarUrl: publicUrl(r.avatarKey),
  }));
}

async function toMe(db: Db | Tx, u: UserRow): Promise<Me> {
  const [today] = await db
    .select({ n: count })
    .from(debates)
    .where(and(eq(debates.authorId, u.id), gt(debates.createdAt, sql`now() - interval '24 hours'`)));
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName ?? u.username,
    email: u.email,
    avatarUrl: publicUrl(u.avatarKey),
    bio: u.bio,
    role: u.role as Me['role'],
    status: u.status as Me['status'],
    showVotes: u.showVotes,
    createdAt: u.createdAt.toISOString(),
    ...(await statsOf(db, u)),
    debatesCreatedToday: today?.n ?? 0,
    votes: await votesOf(db, u.id),
    blockedUsers: await blockedUsersOf(db, u.id),
  };
}

/** GET /me */
export async function getMe(db: Db, userId: string): Promise<Me> {
  return toMe(db, await loadUser(db, eq(users.id, userId)));
}

function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: unknown } | null;
  if (!e) return false;
  return e.code === PG_UNIQUE_VIOLATION || (e.cause !== undefined && isUniqueViolation(e.cause));
}

/** PATCH /me. Blank bio = none; avatarKey null removes the avatar. */
export async function patchMe(db: Db, userId: string, body: PatchMeBody): Promise<Me> {
  assertOwnImage(userId, body.avatarKey);
  try {
    return await db.transaction(async (tx) => {
      await loadUser(tx, eq(users.id, userId));
      const set = {
        ...(body.username !== undefined ? { username: body.username } : {}),
        ...(body.displayName !== undefined ? { displayName: body.displayName } : {}),
        ...(body.bio !== undefined ? { bio: body.bio ? body.bio : null } : {}),
        ...(body.avatarKey !== undefined ? { avatarKey: body.avatarKey } : {}),
        ...(body.showVotes !== undefined ? { showVotes: body.showVotes } : {}),
      };
      const [u] =
        Object.keys(set).length > 0
          ? await tx.update(users).set(set).where(eq(users.id, userId)).returning()
          : await tx.select().from(users).where(eq(users.id, userId));
      if (!u) throw new AppError('NOT_FOUND', 'User not found');
      return toMe(tx, u);
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError('VALIDATION', 'That username is taken', { field: 'username' });
    throw err;
  }
}

/** GET /users/:username. §2.7: votes only when the user turned show_votes on. */
export async function getProfile(db: Db, username: string, viewerId: string | null): Promise<PublicProfile> {
  const u = await loadUser(db, sql`${users.username} = ${username}::citext`);
  const [block] = viewerId
    ? await db
        .select({ id: blocks.blockedId })
        .from(blocks)
        .where(and(eq(blocks.blockerId, viewerId), eq(blocks.blockedId, u.id)))
    : [];
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName ?? u.username,
    avatarUrl: publicUrl(u.avatarKey),
    bio: u.bio,
    createdAt: u.createdAt.toISOString(),
    ...(await statsOf(db, u)),
    votes: u.showVotes ? await votesOf(db, u.id) : null,
    blockedByMe: block !== undefined,
  };
}
