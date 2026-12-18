/** Converts demo content into API-shaped objects (the same shapes the real API returns). */
import { DELETED_USER_LABEL, EDIT_WINDOW_MS, type Side } from '../constants';
import { computeBadges, winnerOf } from '../ranking';
import type { Argument } from '../schemas/arguments';
import type { DebateDetail, DebateResult, DebateSummary } from '../schemas/debates';
import type { UserRef } from '../schemas/users';
import {
  CATEGORIES,
  ME_KEY,
  POSTS,
  authorChangedSide,
  debateByN,
  debateCountsOf,
  postByN,
  depthOf,
  replyCountOf,
  rootOf,
  stanceOf,
  userByKey,
  userStatsOf,
  type ContentDebate,
  type ContentPost,
} from './content';

/** Frozen "now" for the whole mock session. */
export const MOCK_NOW = new Date();
export const hoursAgoIso = (h: number) => new Date(MOCK_NOW.getTime() - h * 3_600_000).toISOString();

/** Posts the signed-in mock user has marked as a strong point. */
const ME_HELPFUL = new Set([2, 5, 23]);

export function userRef(key: string): UserRef {
  const u = userByKey(key);
  if (u.deleted) return { id: null, username: null, displayName: DELETED_USER_LABEL, avatarUrl: null };
  return { id: u.id, username: u.username, displayName: u.displayName, avatarUrl: null };
}

export function badgesOf(key: string) {
  return computeBadges(userStatsOf(key));
}

export function toArgument(post: ContentPost, viewer: string | null = ME_KEY): Argument {
  return {
    id: post.id,
    debateId: debateByN(post.debate).id,
    parentId: post.parent === null ? null : postByN(post.parent).id,
    rootId: rootOf(post).id,
    depth: depthOf(post),
    author: userRef(post.author),
    authorSide: post.side,
    authorChangedSide: authorChangedSide(post),
    body: post.body,
    imageUrl: null,
    helpfulCount: post.helpful,
    persuadedCount: post.persuaded,
    replyCount: replyCountOf(post),
    createdAt: hoursAgoIso(post.hoursAgo),
    editedAt: null,
    viewer: {
      markedHelpful: viewer === ME_KEY && ME_HELPFUL.has(post.n),
      credited: false,
      isMine: viewer === post.author,
    },
  };
}

const isClosed = (d: ContentDebate) => d.endsInHours !== null && d.endsInHours < 0;

export function toSummary(d: ContentDebate): DebateSummary {
  const counts = debateCountsOf(d.n);
  return {
    id: d.id,
    title: d.title,
    sideALabel: d.sideALabel,
    sideBLabel: d.sideBLabel,
    category: CATEGORIES.find((c) => c.id === d.categoryId) ?? null,
    tags: [...d.tags],
    author: userRef(d.author),
    status: isClosed(d) ? 'closed' : 'open',
    counts,
    mindsChanged: counts.changesToA + counts.changesToB,
    endsAt: d.endsInHours === null ? null : hoursAgoIso(-d.endsInHours),
    createdAt: hoursAgoIso(d.createdHoursAgo),
  };
}

function resultOf(d: ContentDebate): DebateResult | null {
  if (!isClosed(d) || d.endsInHours === null) return null;
  const c = debateCountsOf(d.n);
  const best = POSTS.filter((x) => x.debate === d.n && x.persuaded > 0).sort(
    (a, b) => b.persuaded - a.persuaded,
  )[0];
  return {
    votesA: c.votesA,
    votesB: c.votesB,
    winner: winnerOf(c.votesA, c.votesB),
    mindsChanged: c.changesToA + c.changesToB,
    mostPersuasive: best ? toArgument(best) : null,
    closedAt: hoursAgoIso(-d.endsInHours),
  };
}

/** Top-level arguments of one side in a demo debate. */
const topLevelCount = (n: number, side: Side) =>
  POSTS.filter((p) => p.debate === n && p.parent === null && p.side === side).length;

export function toDetail(d: ContentDebate, viewer: string | null = ME_KEY): DebateDetail {
  const summary = toSummary(d);
  const created = new Date(summary.createdAt).getTime();
  return {
    ...summary,
    description: d.description,
    editedAt: null,
    myStance: viewer ? stanceOf(viewer, d.n) : null,
    nextMindChangeAt: null,
    editableUntil: new Date(created + EDIT_WINDOW_MS).toISOString(),
    argumentCountA: topLevelCount(d.n, 'A'),
    argumentCountB: topLevelCount(d.n, 'B'),
    labelsLocked: summary.counts.votesA + summary.counts.votesB > 0,
    isMine: viewer === d.author,
    result: resultOf(d),
  };
}
