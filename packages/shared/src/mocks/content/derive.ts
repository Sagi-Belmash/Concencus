/**
 * Pure derivations over demo content. The db seed recomputes the same numbers
 * with SQL aggregates, so mocks and the seeded DB agree.
 */
import { MAX_REPLY_DEPTH, type Side } from '../../constants';
import { DEBATES, debateByN } from './debates';
import { USERS } from './people';
import { EXTRA_STANCES, POSTS, SWITCHES, postByN, type ContentPost } from './posts';

const key = (user: string, debate: number) => `${user}:${debate}`;

/** Final stance of every named user, keyed `${userKey}:${debateN}`. */
export function namedStances(): Map<string, Side> {
  const m = new Map<string, Side>();
  for (const post of POSTS) {
    const k = key(post.author, post.debate);
    if (!m.has(k)) m.set(k, post.side);
  }
  for (const s of EXTRA_STANCES) m.set(key(s.user, s.debate), s.side);
  for (const s of SWITCHES) m.set(key(s.user, s.debate), postByN(s.credited).side);
  return m;
}

const STANCES = namedStances();

export const stanceOf = (user: string, debate: number): Side | null =>
  STANCES.get(key(user, debate)) ?? null;

/** Stored depth: parent depth + 1, capped at MAX_REPLY_DEPTH. */
export function depthOf(post: ContentPost): number {
  let depth = 0;
  let cur = post;
  while (cur.parent !== null) {
    depth += 1;
    cur = postByN(cur.parent);
  }
  return Math.min(depth, MAX_REPLY_DEPTH);
}

export function rootOf(post: ContentPost): ContentPost {
  let cur = post;
  while (cur.parent !== null) cur = postByN(cur.parent);
  return cur;
}

export const replyCountOf = (post: ContentPost): number =>
  POSTS.filter((x) => x.parent === post.n).length;

export const authorChangedSide = (post: ContentPost): boolean => {
  const now = stanceOf(post.author, post.debate);
  return now !== null && now !== post.side;
};

export function debateCountsOf(n: number) {
  const debate = debateByN(n);
  let votesA = debate.crowd.a;
  let votesB = debate.crowd.b;
  for (const [k, side] of STANCES) {
    if (Number(k.split(':')[1]) !== n) continue;
    if (side === 'A') votesA += 1;
    else votesB += 1;
  }
  const posts = POSTS.filter((x) => x.debate === n);
  const changesToA = posts.filter((x) => x.side === 'A').reduce((s, x) => s + x.persuaded, 0);
  const changesToB = posts.filter((x) => x.side === 'B').reduce((s, x) => s + x.persuaded, 0);
  /** argument_count = all visible posts in the debate (arguments + replies). */
  return { votesA, votesB, changesToA, changesToB, argumentCount: posts.length };
}

export function userStatsOf(userKey: string) {
  const posts = POSTS.filter((x) => x.author === userKey);
  const authored = DEBATES.filter((x) => x.author === userKey);
  const maxDebateVotes = authored.reduce((m, x) => {
    const c = debateCountsOf(x.n);
    return Math.max(m, c.votesA + c.votesB);
  }, 0);
  return {
    debatesStarted: authored.length,
    argumentsPosted: posts.length,
    persuadedCount: posts.reduce((s, x) => s + x.persuaded, 0),
    mindsChanged: SWITCHES.filter((x) => x.user === userKey).length,
    maxDebateVotes,
  };
}

/** Debates where the named user holds a stance. */
export const stancesOfUser = (userKey: string): { debate: number; side: Side }[] =>
  [...STANCES]
    .filter(([k]) => k.startsWith(`${userKey}:`))
    .map(([k, side]) => ({ debate: Number(k.split(':')[1]), side }));

export const isNamedUserKey = (k: string) => USERS.some((u) => u.key === k);
