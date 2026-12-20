/**
 * Mock responses for every GET in the contract. B agents call these from the
 * EXPO_PUBLIC_USE_MOCKS layer. All lists are a single page (nextCursor: null).
 */
import { TAGS_DEFAULT_LIMIT, type ArgumentSort, type FeedSort, type Side } from '../constants';
import { argumentScore, computeBadges, hotScore } from '../ranking';
import type { ArgumentsPage, RepliesPage } from '../schemas/arguments';
import type { CategoriesResponse } from '../schemas/categories';
import type { DebateDetail, FeedPage, SimilarResponse } from '../schemas/debates';
import type { TagsResponse } from '../schemas/tags';
import type { AdminActionsPage, AdminReportsPage, DataExport } from '../schemas/trust';
import type { Me, PublicProfile } from '../schemas/users';
import { MOCK_NOW, hoursAgoIso, toArgument, toDetail, toSummary, userRef } from './build';
import {
  CATEGORIES,
  DEBATES,
  ME_KEY,
  POSTS,
  USERS,
  debateByN,
  stancesOfUser,
  userByKey,
  userStatsOf,
} from './content';

const stats = (key: string) => {
  const { maxDebateVotes: _ignored, ...rest } = userStatsOf(key);
  return rest;
};
const badges = (key: string) => computeBadges(userStatsOf(key));
const votesOf = (key: string) =>
  stancesOfUser(key).map(({ debate, side }) => {
    const d = debateByN(debate);
    return { debateId: d.id, debateTitle: d.title, side, sideLabel: side === 'A' ? d.sideALabel : d.sideBLabel };
  });

/** GET /categories */
export const mockCategories = (): CategoriesResponse => ({ items: CATEGORIES });

/** GET /debates?sort=&category=&tag= (tag already normalised, e.g. via tagSchema) */
export function mockFeed(sort: FeedSort = 'trending', category?: string, tag?: string): FeedPage {
  const items = DEBATES.filter((d) => {
    if (tag && !d.tags.includes(tag)) return false;
    if (!category) return true;
    return CATEGORIES.find((c) => c.id === d.categoryId)?.slug === category;
  })
    .map(toSummary)
    .sort((a, b) => {
      if (sort === 'new') return b.createdAt.localeCompare(a.createdAt);
      if (sort === 'top')
        return b.counts.votesA + b.counts.votesB - (a.counts.votesA + a.counts.votesB);
      return (
        hotScore({ ...b.counts, createdAt: b.createdAt }, MOCK_NOW) -
        hotScore({ ...a.counts, createdAt: a.createdAt }, MOCK_NOW)
      );
    });
  return { items, nextCursor: null };
}

/** GET /debates/:id. Pass viewer null to simulate signed out. */
export function mockDebate(id: string, viewer: string | null = ME_KEY): DebateDetail | null {
  const d = DEBATES.find((x) => x.id === id);
  return d ? toDetail(d, viewer) : null;
}

/** GET /debates/:id/arguments?side=&sort= (top-level only) */
export function mockArguments(
  debateId: string,
  side: Side,
  sort: ArgumentSort = 'top',
  viewer: string | null = ME_KEY,
): ArgumentsPage {
  const items = POSTS.filter(
    (p) => p.parent === null && p.side === side && DEBATES.find((d) => d.n === p.debate)?.id === debateId,
  )
    .map((p) => toArgument(p, viewer))
    .sort((a, b) => {
      if (sort === 'new') return b.createdAt.localeCompare(a.createdAt);
      if (sort === 'persuasive') return b.persuadedCount - a.persuadedCount;
      return argumentScore(b, MOCK_NOW) - argumentScore(a, MOCK_NOW);
    });
  return { items, nextCursor: null };
}

/** GET /arguments/:id/replies: descendants up to 3 levels below :id, oldest first. */
export function mockReplies(argumentId: string, viewer: string | null = ME_KEY): RepliesPage | null {
  const parent = POSTS.find((p) => p.id === argumentId);
  if (!parent) return null;
  const out: typeof POSTS = [];
  let level = [parent.n];
  for (let i = 0; i < 3 && level.length > 0; i++) {
    const next = POSTS.filter((p) => p.parent !== null && level.includes(p.parent));
    out.push(...next);
    level = next.map((p) => p.n);
  }
  out.sort((a, b) => b.hoursAgo - a.hoursAgo);
  return {
    parent: toArgument(parent, viewer),
    items: out.map((p) => toArgument(p, viewer)),
    nextCursor: null,
  };
}

/** GET /me */
export function mockMe(): Me {
  const u = userByKey(ME_KEY);
  const createdToday = DEBATES.filter((d) => d.author === ME_KEY && d.createdHoursAgo < 24).length;
  const blocked = userByKey('omer');
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    email: 'maya@example.com',
    avatarUrl: null,
    bio: u.bio,
    role: u.role,
    status: 'active',
    showVotes: u.showVotes,
    createdAt: hoursAgoIso(u.createdDaysAgo * 24),
    stats: stats(ME_KEY),
    badges: badges(ME_KEY),
    debatesCreatedToday: createdToday,
    votes: votesOf(ME_KEY),
    blockedUsers: [{ ...userRef(blocked.key), id: blocked.id, username: blocked.username }],
  };
}

/** GET /users/:username */
export function mockProfile(username: string): PublicProfile | null {
  const u = USERS.find((x) => x.username.toLowerCase() === username.toLowerCase() && !x.deleted);
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    avatarUrl: null,
    bio: u.bio,
    createdAt: hoursAgoIso(u.createdDaysAgo * 24),
    stats: stats(u.key),
    badges: badges(u.key),
    votes: u.showVotes ? votesOf(u.key) : null,
    blockedByMe: u.key === 'omer',
  };
}

/** GET /debates/similar?title=: crude word overlap stand-in for pg_trgm. */
export function mockSimilar(title: string): SimilarResponse {
  const words = new Set(title.toLowerCase().match(/[a-z]{4,}/g) ?? []);
  const items = DEBATES.filter((d) => d.endsInHours === null || d.endsInHours > 0)
    .map((d) => {
      const dw = d.title.toLowerCase().match(/[a-z]{4,}/g) ?? [];
      const hits = dw.filter((w) => words.has(w)).length;
      const similarity = dw.length ? hits / Math.max(dw.length, words.size) : 0;
      return { d, similarity };
    })
    .filter((x) => x.similarity > 0.6)
    .map(({ d, similarity }) => {
      const s = toSummary(d);
      return {
        id: s.id,
        title: s.title,
        sideALabel: s.sideALabel,
        sideBLabel: s.sideBLabel,
        counts: s.counts,
        similarity: Math.min(1, similarity),
      };
    });
  return { items };
}

/** GET /tags?q=&limit=: prefix match with q, else most popular. q already normalised (tagsQuerySchema). */
export function mockTags(q?: string, limit: number = TAGS_DEFAULT_LIMIT): TagsResponse {
  const counts = new Map<string, number>();
  for (const d of DEBATES) for (const t of d.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const items = [...counts]
    .filter(([name]) => !q || name.startsWith(q))
    .map(([name, debateCount]) => ({ name, debateCount }))
    .sort((a, b) => b.debateCount - a.debateCount || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .slice(0, limit);
  return { items };
}

/** GET /admin/reports */
export function mockAdminReports(): AdminReportsPage {
  const target = POSTS.find((p) => p.n === 8)!;
  return {
    items: [
      {
        id: '00000000-0000-4000-8005-000000000001',
        targetType: 'argument',
        targetId: target.id,
        targetPreview: target.body,
        targetStatus: 'visible',
        reason: 'Off-topic and dismissive',
        reporter: userRef('noa'),
        reportCount: 2,
        status: 'open',
        createdAt: hoursAgoIso(3),
      },
      {
        id: '00000000-0000-4000-8005-000000000002',
        targetType: 'debate',
        targetId: debateByN(12).id,
        targetPreview: debateByN(12).title,
        targetStatus: 'open',
        reason: 'Spam / joke debate',
        reporter: userRef('lior'),
        reportCount: 1,
        status: 'open',
        createdAt: hoursAgoIso(1),
      },
    ],
    nextCursor: null,
  };
}

/** GET /admin/actions */
export const mockAdminActions = (): AdminActionsPage => ({ items: [], nextCursor: null });

/** GET /me/export */
export function mockExport(): DataExport {
  return {
    exportedAt: MOCK_NOW.toISOString(),
    user: { ...mockMe() },
    stances: stancesOfUser(ME_KEY).map(({ debate, side }) => ({ debateId: debateByN(debate).id, side })),
    posts: POSTS.filter((p) => p.author === ME_KEY).map((p) => toArgument(p)),
  };
}
