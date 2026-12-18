import type { Argument, ArgumentsPage, RepliesPage } from '@consensus/shared';
import type { InfiniteData, QueryClient, QueryKey } from '@tanstack/react-query';
import { qk } from '../../api/queryKeys';

export type CacheSnapshot = Array<[QueryKey, unknown]>;

const REPLIES_ALL = ['replies'] as const;

type Patch = (a: Argument) => Argument;

function patchRepliesPage(page: RepliesPage, id: string, fn: Patch): RepliesPage {
  return {
    ...page,
    parent: page.parent.id === id ? fn(page.parent) : page.parent,
    items: page.items.map((a) => (a.id === id ? fn(a) : a)),
  };
}

function isInfinite<T>(x: unknown): x is InfiniteData<T> {
  return typeof x === 'object' && x !== null && 'pages' in x;
}

function isRepliesPage(x: unknown): x is RepliesPage {
  return typeof x === 'object' && x !== null && 'parent' in x && 'items' in x;
}

/** Snapshot every cached list a post can live in (argument columns + reply threads). */
export async function snapshotPosts(qc: QueryClient, debateId: string): Promise<CacheSnapshot> {
  await Promise.all([
    qc.cancelQueries({ queryKey: qk.argumentsAll(debateId) }),
    qc.cancelQueries({ queryKey: REPLIES_ALL }),
  ]);
  return [...qc.getQueriesData({ queryKey: qk.argumentsAll(debateId) }), ...qc.getQueriesData({ queryKey: REPLIES_ALL })];
}

export function restoreSnapshot(qc: QueryClient, snapshot: CacheSnapshot): void {
  for (const [key, data] of snapshot) qc.setQueryData(key, data);
}

/** Apply fn to the post with this id wherever it is cached. */
export function patchPost(qc: QueryClient, debateId: string, id: string, fn: Patch): void {
  qc.setQueriesData<InfiniteData<ArgumentsPage>>({ queryKey: qk.argumentsAll(debateId) }, (old) =>
    old
      ? { ...old, pages: old.pages.map((p) => ({ ...p, items: p.items.map((a) => (a.id === id ? fn(a) : a)) })) }
      : old,
  );
  qc.setQueriesData<unknown>({ queryKey: REPLIES_ALL }, (old: unknown) => {
    if (isInfinite<RepliesPage>(old)) {
      return { ...old, pages: old.pages.map((p) => patchRepliesPage(p, id, fn)) };
    }
    if (isRepliesPage(old)) return patchRepliesPage(old, id, fn);
    return old;
  });
}
