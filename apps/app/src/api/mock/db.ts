import type {
  Argument,
  ArgumentSort,
  ArgumentsPage,
  DebateDetail,
  DebateSummary,
  FeedPage,
  FeedSort,
  Me,
  RepliesPage,
  Side,
} from '@consensus/shared';
import { argumentScore, MAX_REPLY_DEPTH } from '@consensus/shared';
import { MOCK_NOW, mockArguments, mockDebate, mockFeed, mockMe, mockReplies } from '@consensus/shared/mocks';

/**
 * In-memory overlay on the stateless fixtures so mock-mode writes persist across refetches.
 * Mock write handlers (in each src/api/<resource>.ts) read with get*() and save with put*().
 */
const debates = new Map<string, DebateDetail>();
const createdDebates: DebateDetail[] = [];
const posts = new Map<string, Argument>();
const createdPosts: Argument[] = [];
let me: Me | null = null;

const overlayPost = (a: Argument): Argument => posts.get(a.id) ?? a;

function toSummary(d: DebateDetail): DebateSummary {
  const { id, title, sideALabel, sideBLabel, category, tags, author, status, counts, mindsChanged, endsAt, createdAt } = d;
  return { id, title, sideALabel, sideBLabel, category, tags, author, status, counts, mindsChanged, endsAt, createdAt };
}

export const mockDb = {
  getDebate(id: string): DebateDetail | null {
    const cached = debates.get(id);
    if (cached) return cached;
    const fresh = mockDebate(id);
    if (fresh) debates.set(id, fresh);
    return fresh;
  },

  putDebate(d: DebateDetail): void {
    debates.set(d.id, d);
  },

  addDebate(d: DebateDetail): void {
    createdDebates.unshift(d);
    debates.set(d.id, d);
  },

  feed(sort: FeedSort, category: string | null, tag: string | null = null): FeedPage {
    const base = mockFeed(sort, category ?? undefined, tag ?? undefined).items.map((s) => {
      const d = debates.get(s.id);
      return d ? toSummary(d) : s;
    });
    const mine = createdDebates
      .map((d) => debates.get(d.id) ?? d)
      .filter((d) => !category || d.category?.slug === category)
      .filter((d) => !tag || d.tags.includes(tag))
      .map(toSummary);
    return { items: [...mine, ...base], nextCursor: null };
  },

  getPost(id: string): Argument | null {
    const cached = posts.get(id);
    if (cached) return cached;
    return mockReplies(id)?.parent ?? null;
  },

  putPost(a: Argument): void {
    posts.set(a.id, a);
  },

  addPost(a: Argument): void {
    createdPosts.unshift(a);
    posts.set(a.id, a);
  },

  arguments(debateId: string, side: Side, sort: ArgumentSort): ArgumentsPage {
    const mine = createdPosts.filter((p) => p.debateId === debateId && p.depth === 0 && p.authorSide === side);
    const items = [...mine.map(overlayPost), ...mockArguments(debateId, side, sort).items.map(overlayPost)];
    items.sort((a, b) => {
      if (sort === 'new') return b.createdAt.localeCompare(a.createdAt);
      if (sort === 'persuasive') return b.persuadedCount - a.persuadedCount;
      return argumentScore(b, MOCK_NOW) - argumentScore(a, MOCK_NOW);
    });
    return { items, nextCursor: null };
  },

  replies(argumentId: string): RepliesPage | null {
    const parent = this.getPost(argumentId);
    if (!parent) return null;
    const fixture = mockReplies(argumentId)?.items ?? [];
    const items = fixture.map(overlayPost);
    let level = [argumentId];
    for (let i = 0; i < MAX_REPLY_DEPTH && level.length > 0; i++) {
      const next = [...items, ...createdPosts].filter((p) => p.parentId !== null && level.includes(p.parentId));
      for (const p of next) if (!items.some((x) => x.id === p.id)) items.push(overlayPost(p));
      level = next.map((p) => p.id);
    }
    items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return { parent, items, nextCursor: null };
  },

  getMe(): Me {
    me ??= mockMe();
    return me;
  },

  putMe(next: Me): void {
    me = next;
  },

  isBlocked(userId: string | null): boolean {
    return userId !== null && this.getMe().blockedUsers.some((b) => b.id === userId);
  },
};
