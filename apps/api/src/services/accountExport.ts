import {
  argumentsTable,
  blocks,
  debates,
  mindChanges,
  reactions,
  reports,
  stances,
  users,
  type Db,
} from '@consensus/db';
import { AppError } from '@consensus/shared';
import { asc, eq } from 'drizzle-orm';

/**
 * GET /me/export: everything the user created or chose, and nothing about other people
 * beyond ids (and the public username of users they blocked).
 * TODO(A1): no shared export schema yet; shape is defined here.
 */
export async function exportAccount(db: Db, userId: string) {
  const [profile] = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      email: users.email,
      bio: users.bio,
      avatarKey: users.avatarKey,
      role: users.role,
      status: users.status,
      createdAt: users.createdAt,
      mindsChanged: users.mindsChanged,
      persuadedCount: users.persuadedCount,
      showVotes: users.showVotes,
      deletedAt: users.deletedAt,
    })
    .from(users)
    .where(eq(users.id, userId));
  if (!profile || profile.deletedAt) throw new AppError('UNAUTHENTICATED', 'Sign in to continue');
  const { showVotes, deletedAt: _deletedAt, ...profileFields } = profile;

  const [ownDebates, posts, votes, changes, helpful, filed, blocked] = await Promise.all([
    db
      .select({
        id: debates.id,
        title: debates.title,
        description: debates.description,
        sideALabel: debates.sideALabel,
        sideBLabel: debates.sideBLabel,
        categoryId: debates.categoryId,
        status: debates.status,
        endsAt: debates.endsAt,
        createdAt: debates.createdAt,
        editedAt: debates.editedAt,
      })
      .from(debates)
      .where(eq(debates.authorId, userId))
      .orderBy(asc(debates.createdAt)),
    db
      .select({
        id: argumentsTable.id,
        debateId: argumentsTable.debateId,
        parentId: argumentsTable.parentId,
        depth: argumentsTable.depth,
        side: argumentsTable.authorSide,
        body: argumentsTable.body,
        imageKey: argumentsTable.imageKey,
        status: argumentsTable.status,
        helpfulCount: argumentsTable.helpfulCount,
        persuadedCount: argumentsTable.persuadedCount,
        createdAt: argumentsTable.createdAt,
        editedAt: argumentsTable.editedAt,
      })
      .from(argumentsTable)
      .where(eq(argumentsTable.authorId, userId))
      .orderBy(asc(argumentsTable.createdAt)),
    db
      .select({
        debateId: stances.debateId,
        debateTitle: debates.title,
        side: stances.side,
        sideALabel: debates.sideALabel,
        sideBLabel: debates.sideBLabel,
        createdAt: stances.createdAt,
        updatedAt: stances.updatedAt,
      })
      .from(stances)
      .innerJoin(debates, eq(debates.id, stances.debateId))
      .where(eq(stances.userId, userId))
      .orderBy(asc(stances.createdAt)),
    db
      .select({
        debateId: mindChanges.debateId,
        fromSide: mindChanges.fromSide,
        toSide: mindChanges.toSide,
        creditedArgumentId: mindChanges.creditedArgumentId,
        note: mindChanges.note,
        createdAt: mindChanges.createdAt,
      })
      .from(mindChanges)
      .where(eq(mindChanges.userId, userId))
      .orderBy(asc(mindChanges.createdAt)),
    db
      .select({ argumentId: reactions.argumentId, kind: reactions.kind, createdAt: reactions.createdAt })
      .from(reactions)
      .where(eq(reactions.userId, userId))
      .orderBy(asc(reactions.createdAt)),
    db
      .select({
        id: reports.id,
        targetType: reports.targetType,
        targetId: reports.targetId,
        reason: reports.reason,
        status: reports.status,
        createdAt: reports.createdAt,
      })
      .from(reports)
      .where(eq(reports.reporterId, userId))
      .orderBy(asc(reports.createdAt)),
    db
      .select({ userId: blocks.blockedId, username: users.username, createdAt: blocks.createdAt })
      .from(blocks)
      .innerJoin(users, eq(users.id, blocks.blockedId))
      .where(eq(blocks.blockerId, userId))
      .orderBy(asc(blocks.createdAt)),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    profile: profileFields,
    settings: { showVotes },
    debates: ownDebates,
    posts,
    stances: votes.map(({ sideALabel, sideBLabel, ...v }) => ({
      ...v,
      sideLabel: v.side === 'A' ? sideALabel : sideBLabel,
    })),
    mindChanges: changes,
    helpfulReactions: helpful,
    reports: filed,
    blocks: blocked,
  };
}

export type AccountExport = Awaited<ReturnType<typeof exportAccount>>;
