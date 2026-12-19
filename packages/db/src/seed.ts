/**
 * Demo seed. Builds rows from @consensus/shared/mocks content (same IDs as the
 * app's mock fixtures), then recomputes every counter from the source tables.
 * Wipes all data first. Refuses any non-local DATABASE_URL (e.g. Neon) unless SEED_FORCE=1.
 */
import { sql } from 'drizzle-orm';
import { otherSide } from '@consensus/shared';
import { content } from '@consensus/shared/mocks';
import { closeEndedDebates, reconcileCounters, refreshHotScores } from './reconcile';
import { createDb, schema } from './index';

const {
  CATEGORIES, CROWD_SIZE, DEBATES, POSTS, SWITCHES, USERS,
  crowdUser, debateByN, depthOf, namedStances, postByN, rootOf, userByKey,
} = content;

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', 'postgres', 'db']);
const target = new URL(process.env.DATABASE_URL ?? 'postgres://invalid');
console.log(`seed target: ${target.hostname}:${target.port || 5432}${target.pathname}`);
if (!LOCAL_HOSTS.has(target.hostname) && process.env.SEED_FORCE !== '1') {
  throw new Error(`Refusing to wipe non-local DB ${target.hostname} (set SEED_FORCE=1 to override)`);
}

const now = Date.now();
const ago = (hours: number) => new Date(now - hours * 3_600_000);

const { db, client } = createDb(process.env.DATABASE_URL, { max: 1 });

try {
  await db.transaction(async (tx) => {
    await tx.execute(sql`truncate table vote_snapshots, notifications, moderation_actions, reports, blocks, debate_tags, tags,
      reactions, mind_changes, arguments, stances, debates, categories, users restart identity cascade`);

    await tx.insert(schema.categories).values(CATEGORIES);
    await tx.execute(sql`select setval('categories_id_seq', (select max(id) from categories))`);

    await tx.insert(schema.users).values([
      ...USERS.map((u) => ({
        id: u.id,
        authId: u.authId,
        username: u.deleted ? `deleted_${u.id.slice(-8)}` : u.username,
        displayName: u.deleted ? null : u.displayName,
        email: u.deleted ? null : `${u.username}@example.com`,
        bio: u.deleted ? null : u.bio,
        role: u.role,
        status: u.deleted ? 'deleted' : 'active',
        showVotes: u.showVotes,
        deletedAt: u.deleted ? ago(24) : null,
        createdAt: ago(u.createdDaysAgo * 24),
      })),
      ...Array.from({ length: CROWD_SIZE }, (_, i) => ({ ...crowdUser(i), createdAt: ago(24 * 20) })),
    ]);

    await tx.insert(schema.debates).values(
      DEBATES.map((d) => ({
        id: d.id,
        authorId: userByKey(d.author).id,
        categoryId: d.categoryId,
        title: d.title,
        description: d.description,
        sideALabel: d.sideALabel,
        sideBLabel: d.sideBLabel,
        endsAt: d.endsInHours === null ? null : ago(-d.endsInHours),
        createdAt: ago(d.createdHoursAgo),
      })),
    );

    const tagNames = [...new Set(DEBATES.flatMap((d) => d.tags))].sort();
    const tagRows = await tx
      .insert(schema.tags)
      .values(tagNames.map((name) => ({ name })))
      .returning({ id: schema.tags.id, name: schema.tags.name });
    const tagId = new Map(tagRows.map((t) => [t.name, t.id]));
    await tx.insert(schema.debateTags).values(
      DEBATES.flatMap((d) =>
        d.tags.map((name) => {
          const id = tagId.get(name);
          if (id === undefined) throw new Error(`Seed tag missing: ${name}`);
          return { debateId: d.id, tagId: id };
        }),
      ),
    );

    await tx.insert(schema.argumentsTable).values(
      POSTS.map((p) => ({
        id: p.id,
        debateId: debateByN(p.debate).id,
        authorId: userByKey(p.author).id,
        authorSide: p.side,
        parentId: p.parent === null ? null : postByN(p.parent).id,
        rootId: p.parent === null ? null : rootOf(p).id,
        depth: depthOf(p),
        body: p.body,
        createdAt: ago(p.hoursAgo),
      })),
    );

    // Stances: named users (final side) + crowd (first `a` on A, next `b` on B).
    const stanceRows: (typeof schema.stances.$inferInsert)[] = [];
    for (const [k, side] of namedStances()) {
      const [userKey, n] = k.split(':') as [string, string];
      const d = debateByN(Number(n));
      stanceRows.push({ userId: userByKey(userKey).id, debateId: d.id, side, createdAt: ago(d.createdHoursAgo - 0.5) });
    }
    const crowdOnSide = new Map<string, string[]>(); // `${debateN}:${side}` → crowd user ids
    for (const d of DEBATES) {
      for (let i = 0; i < d.crowd.a + d.crowd.b; i++) {
        const side = i < d.crowd.a ? 'A' : 'B';
        const id = crowdUser(i).id;
        stanceRows.push({ userId: id, debateId: d.id, side, createdAt: ago(d.createdHoursAgo * (0.5 + 0.5 * Math.random())) });
        const key = `${d.n}:${side}`;
        crowdOnSide.set(key, [...(crowdOnSide.get(key) ?? []), id]);
      }
    }
    await tx.insert(schema.stances).values(stanceRows);

    // Mind changes: named switchers first, then crowd users of the credited side.
    const mcRows: (typeof schema.mindChanges.$inferInsert)[] = [];
    for (const s of SWITCHES) {
      const credited = postByN(s.credited);
      mcRows.push({
        userId: userByKey(s.user).id,
        debateId: debateByN(s.debate).id,
        fromSide: otherSide(credited.side),
        toSide: credited.side,
        creditedArgumentId: credited.id,
        note: s.note,
        createdAt: ago(s.hoursAgo),
      });
    }
    for (const p of POSTS) {
      const named = SWITCHES.filter((s) => s.credited === p.n).length;
      const pool = crowdOnSide.get(`${p.debate}:${p.side}`) ?? [];
      for (let i = 0; i < p.persuaded - named; i++) {
        const userId = pool.shift(); // each crowd user changes their mind at most once per debate
        if (!userId) throw new Error(`Not enough crowd on ${p.debate}:${p.side} for post ${p.n}`);
        mcRows.push({
          userId,
          debateId: debateByN(p.debate).id,
          fromSide: otherSide(p.side),
          toSide: p.side,
          creditedArgumentId: p.id,
          // before every crowd stance time (>= created/2), after the post
          createdAt: ago(Math.max(0.05, p.hoursAgo * 0.5 * Math.random())),
        });
      }
    }
    if (mcRows.length) await tx.insert(schema.mindChanges).values(mcRows);

    // Helpful reactions: maya on a few posts (matches mocks), crowd for the rest.
    const maya = userByKey('maya').id;
    const mayaHelpful = new Set([2, 5, 23]);
    const reactionRows: (typeof schema.reactions.$inferInsert)[] = [];
    for (const p of POSTS) {
      const mine = mayaHelpful.has(p.n) && p.helpful > 0;
      if (mine) reactionRows.push({ userId: maya, argumentId: p.id });
      for (let i = 0; i < p.helpful - (mine ? 1 : 0); i++)
        reactionRows.push({ userId: crowdUser(i).id, argumentId: p.id });
    }
    await tx.insert(schema.reactions).values(reactionRows);

    await tx.insert(schema.blocks).values({ blockerId: maya, blockedId: userByKey('omer').id });
    await tx.insert(schema.reports).values([
      { reporterId: userByKey('noa').id, targetType: 'argument', targetId: postByN(8).id, reason: 'Off-topic and dismissive', createdAt: ago(3) },
      { reporterId: userByKey('dan').id, targetType: 'argument', targetId: postByN(8).id, reason: 'Not an argument', createdAt: ago(2) },
      { reporterId: userByKey('lior').id, targetType: 'debate', targetId: debateByN(12).id, reason: 'Spam / joke debate', createdAt: ago(1) },
    ]);
  });

  const fixed = await reconcileCounters(db);
  await closeEndedDebates(db);
  await refreshHotScores(db);
  const [row] = await db.execute<{ debates: number; args: number; stances: number; mc: number }>(sql`
    select (select count(*) from debates)::int as debates, (select count(*) from arguments)::int as args,
           (select count(*) from stances)::int as stances, (select count(*) from mind_changes)::int as mc`);
  console.log('seeded', row, 'counters set', {
    debates: fixed.debates.length, arguments: fixed.arguments.length, users: fixed.users.length,
  });
} finally {
  await client.end();
}
