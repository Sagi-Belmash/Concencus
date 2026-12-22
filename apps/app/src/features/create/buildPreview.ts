import type { Category, CreateDebateInput, DebateSummary, Me } from '@consensus/shared';
import { END_OPTION_MS } from '@consensus/shared';

export function buildPreview(v: Partial<CreateDebateInput>, categories: Category[], me: Me | undefined): DebateSummary {
  const now = Date.now();
  const endMs = END_OPTION_MS[v.endsIn ?? 'none'];
  return {
    id: 'preview',
    title: v.title?.trim() || 'Your question appears here',
    sideALabel: v.sideALabel?.trim() || 'Side A',
    sideBLabel: v.sideBLabel?.trim() || 'Side B',
    category: categories.find((c) => c.id === v.categoryId) ?? null,
    tags: (v.tags ?? []).filter((t): t is string => !!t),
    author: {
      id: me?.id ?? null,
      username: me?.username ?? null,
      displayName: me?.displayName ?? 'You',
      avatarUrl: me?.avatarUrl ?? null,
    },
    status: 'open',
    counts: { votesA: 0, votesB: 0, changesToA: 0, changesToB: 0, argumentCount: 0 },
    mindsChanged: 0,
    endsAt: endMs === null ? null : new Date(now + endMs).toISOString(),
    createdAt: new Date(now).toISOString(),
  };
}
