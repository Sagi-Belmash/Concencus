import { sql } from 'drizzle-orm';
import { HOT_SCORE_SQL } from '@consensus/shared';
import type { Db } from './index';

/**
 * Recompute every denormalized counter from its source tables
 * (stances, mind_changes, reactions, arguments). Used by the seed and by
 * C3's nightly reconciliation job. Returns how many rows were corrected.
 */
export async function reconcileCounters(db: Db) {
  const debates = await db.execute(sql`
    with s as (
      select d.id,
        (select count(*) from stances st where st.debate_id = d.id and st.side = 'A')::int as votes_a,
        (select count(*) from stances st where st.debate_id = d.id and st.side = 'B')::int as votes_b,
        (select count(*) from mind_changes m where m.debate_id = d.id and m.to_side = 'A')::int as changes_to_a,
        (select count(*) from mind_changes m where m.debate_id = d.id and m.to_side = 'B')::int as changes_to_b,
        (select count(*) from arguments a where a.debate_id = d.id and a.status = 'visible')::int as argument_count
      from debates d
    )
    update debates d set
      votes_a = s.votes_a, votes_b = s.votes_b,
      changes_to_a = s.changes_to_a, changes_to_b = s.changes_to_b,
      argument_count = s.argument_count
    from s
    where d.id = s.id and (d.votes_a, d.votes_b, d.changes_to_a, d.changes_to_b, d.argument_count)
      is distinct from (s.votes_a, s.votes_b, s.changes_to_a, s.changes_to_b, s.argument_count)
  `);

  const args = await db.execute(sql`
    with s as (
      select a.id,
        (select count(*) from reactions r where r.argument_id = a.id and r.kind = 'helpful')::int as helpful_count,
        (select count(*) from mind_changes m where m.credited_argument_id = a.id)::int as persuaded_count,
        (select count(*) from arguments c where c.parent_id = a.id and c.status = 'visible')::int as reply_count
      from arguments a
    )
    update arguments a set
      helpful_count = s.helpful_count, persuaded_count = s.persuaded_count, reply_count = s.reply_count
    from s
    where a.id = s.id and (a.helpful_count, a.persuaded_count, a.reply_count)
      is distinct from (s.helpful_count, s.persuaded_count, s.reply_count)
  `);

  const users = await db.execute(sql`
    with s as (
      select u.id,
        (select count(*) from mind_changes m where m.user_id = u.id)::int as minds_changed,
        (select count(*) from mind_changes m join arguments a on a.id = m.credited_argument_id
          where a.author_id = u.id)::int as persuaded_count
      from users u
    )
    update users u set minds_changed = s.minds_changed, persuaded_count = s.persuaded_count
    from s
    where u.id = s.id and (u.minds_changed, u.persuaded_count) is distinct from (s.minds_changed, s.persuaded_count)
  `);

  return { debates: debates.count, arguments: args.count, users: users.count };
}

/** §2.15 trending score for all open debates (C3's 5-minute job). */
export async function refreshHotScores(db: Db) {
  const res = await db.execute(
    sql`update debates set hot_score = ${sql.raw(HOT_SCORE_SQL)} where status = 'open'`,
  );
  return res.count;
}

/** Flip debates past ends_at to closed (C3's job; the API also checks ends_at on every write). */
export async function closeEndedDebates(db: Db) {
  return db.execute<{ id: string }>(
    sql`update debates set status = 'closed' where status = 'open' and ends_at <= now() returning id`,
  );
}
