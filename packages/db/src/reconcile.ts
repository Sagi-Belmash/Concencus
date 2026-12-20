import { sql, type SQL } from 'drizzle-orm';
import { HOT_SCORE_SQL } from '@consensus/shared';
import type { Db } from './index';

/**
 * Counter definitions: each counter = an aggregate over its source table.
 * Note: argument_count and reply_count count only `visible` posts, so whoever hides
 * or restores a post (C4 moderation, admin console) must adjust them in the same transaction.
 */
const DEBATE_TRUTH = sql`
  select
    (select count(*) from stances st where st.debate_id = d.id and st.side = 'A')::int as votes_a,
    (select count(*) from stances st where st.debate_id = d.id and st.side = 'B')::int as votes_b,
    (select count(*) from mind_changes m where m.debate_id = d.id and m.to_side = 'A')::int as changes_to_a,
    (select count(*) from mind_changes m where m.debate_id = d.id and m.to_side = 'B')::int as changes_to_b,
    (select count(*) from arguments a where a.debate_id = d.id and a.status = 'visible')::int as argument_count`;

const ARGUMENT_TRUTH = sql`
  select
    (select count(*) from reactions r where r.argument_id = a.id and r.kind = 'helpful')::int as helpful_count,
    (select count(*) from mind_changes m where m.credited_argument_id = a.id)::int as persuaded_count,
    (select count(*) from arguments c where c.parent_id = a.id and c.status = 'visible')::int as reply_count`;

const USER_TRUTH = sql`
  select
    (select count(*) from mind_changes m where m.user_id = u.id)::int as minds_changed,
    (select count(*) from mind_changes m join arguments a on a.id = m.credited_argument_id
      where a.author_id = u.id)::int as persuaded_count`;

type Target = {
  table: 'debates' | 'arguments' | 'users';
  alias: 'd' | 'a' | 'u';
  cols: string[];
  truth: SQL;
};

const TARGETS: Target[] = [
  { table: 'debates', alias: 'd', truth: DEBATE_TRUTH,
    cols: ['votes_a', 'votes_b', 'changes_to_a', 'changes_to_b', 'argument_count'] },
  { table: 'arguments', alias: 'a', truth: ARGUMENT_TRUTH,
    cols: ['helpful_count', 'persuaded_count', 'reply_count'] },
  { table: 'users', alias: 'u', truth: USER_TRUTH, cols: ['minds_changed', 'persuaded_count'] },
];

async function fixTarget(db: Db, t: Target): Promise<string[]> {
  const tbl = sql.raw(`${t.table} ${t.alias}`);
  const stored = sql.raw(`(${t.cols.map((c) => `${t.alias}.${c}`).join(', ')})`);
  const truth = sql.raw(`(${t.cols.map((c) => `s.${c}`).join(', ')})`);

  // 1. Find drifted rows without locking anything.
  const drifted = await db.execute<{ id: string }>(sql`
    select ${sql.raw(t.alias)}.id from ${tbl}
    cross join lateral (${t.truth}) s
    where ${stored} is distinct from ${truth}`);

  // 2. Fix each one in its own short transaction: lock the row FIRST, then recount.
  //    The recount runs in a later statement, so it sees every write committed before
  //    the lock was granted. Concurrent votes wait on the lock and apply their +1 after.
  const sets = sql.raw(t.cols.map((c) => `${c} = s.${c}`).join(', '));
  const fixed: string[] = [];
  for (const { id } of drifted) {
    await db.transaction(async (tx) => {
      await tx.execute(sql`select 1 from ${sql.raw(t.table)} where id = ${id} for update`);
      const res = await tx.execute(sql`
        update ${tbl} set ${sets}
        from (${t.truth} from ${sql.raw(t.table)} ${sql.raw(t.alias)} where ${sql.raw(t.alias)}.id = ${id}) s
        where ${sql.raw(t.alias)}.id = ${id} and ${stored} is distinct from ${truth}`);
      if (res.count > 0) fixed.push(id);
    });
  }
  return fixed;
}

/**
 * Recompute every denormalized counter from its source tables. Safe on a live DB
 * (per-row lock, then recount). Used by the seed and C3's nightly job.
 * Returns the ids that had drifted; alert if any are non-empty.
 */
export async function reconcileCounters(db: Db) {
  const [debates, args, users] = [
    await fixTarget(db, TARGETS[0]!),
    await fixTarget(db, TARGETS[1]!),
    await fixTarget(db, TARGETS[2]!),
  ];
  return { debates, arguments: args, users };
}

/**
 * §2.15 trending score (C3's 5-minute job). Skips rows whose score barely moved.
 * Every debate the feed lists (all but removed), not only open ones: a closed or locked
 * debate must keep decaying, or it freezes at its peak and climbs Trending as others decay.
 */
export async function refreshHotScores(db: Db) {
  const res = await db.execute(sql`
    update debates set hot_score = ${sql.raw(HOT_SCORE_SQL)}
    where status <> 'removed' and abs(hot_score - ${sql.raw(HOT_SCORE_SQL)}) > 1e-6`);
  return res.count;
}

/**
 * Flip debates past ends_at to closed (C3's job; the API also checks ends_at on every write).
 * Locked debates close too: both are read-only, and closing gives them their result card.
 * Whoever adds "unlock" (C4) must not reopen a debate whose ends_at has passed.
 */
export async function closeEndedDebates(db: Db) {
  return db.execute<{ id: string }>(
    sql`update debates set status = 'closed'
        where status in ('open', 'locked') and ends_at <= now() returning id`,
  );
}
