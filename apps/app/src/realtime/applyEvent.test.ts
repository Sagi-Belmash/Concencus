import type { Argument, ArgumentsPage, DebateDetail } from '@consensus/shared';
import { QueryClient, type InfiniteData } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { qk } from '../api/queryKeys';
import { applyEvent } from './applyEvent';
import { resolveWsUrl } from './wsUrl';

const D = '00000000-0000-4000-8000-000000000001';
const ARG = '00000000-0000-4000-8000-0000000000a1';

const counts = { votesA: 3, votesB: 4, changesToA: 1, changesToB: 2, argumentCount: 5 };
// Only the fields applyEvent touches matter; the rest is irrelevant to the reducer.
const debate = {
  id: D,
  status: 'open',
  counts: { votesA: 0, votesB: 0, changesToA: 0, changesToB: 0, argumentCount: 0 },
  mindsChanged: 0,
  result: null,
} as unknown as DebateDetail;
const post = { id: ARG, persuadedCount: 0 } as unknown as Argument;

function client() {
  const qc = new QueryClient();
  qc.setQueryData(qk.debate(D), debate);
  const page: InfiniteData<ArgumentsPage> = { pages: [{ items: [post], nextCursor: null }], pageParams: [null] };
  qc.setQueryData(qk.arguments(D, 'A', 'top'), page);
  return qc;
}
const detail = (qc: QueryClient) => qc.getQueryData<DebateDetail>(qk.debate(D))!;

describe('applyEvent', () => {
  it('counts.updated replaces counts and the hero mind-change counter', () => {
    const qc = client();
    applyEvent(qc, { type: 'counts.updated', debateId: D, counts });
    expect(detail(qc)).toMatchObject({ counts, mindsChanged: 3 });
  });

  it('counts.updated is skipped while our own vote or mind change is in flight', async () => {
    for (const mutationKey of [qk.voteMutation(D), qk.mindChangeMutation(D)]) {
      const qc = client();
      let finish = () => {};
      const gate = new Promise<void>((r) => (finish = r));
      const pending = qc
        .getMutationCache()
        .build(qc, { mutationKey, mutationFn: () => gate })
        .execute(undefined);
      applyEvent(qc, { type: 'counts.updated', debateId: D, counts });
      expect(detail(qc).counts.votesA).toBe(0);
      finish();
      await pending;
      applyEvent(qc, { type: 'counts.updated', debateId: D, counts });
      expect(detail(qc).counts).toEqual(counts);
    }
  });

  it('a write on another debate does not block live counts', () => {
    const qc = client();
    void qc
      .getMutationCache()
      .build(qc, { mutationKey: qk.voteMutation('other'), mutationFn: () => new Promise<void>(() => {}) })
      .execute(undefined);
    applyEvent(qc, { type: 'counts.updated', debateId: D, counts });
    expect(detail(qc).counts).toEqual(counts);
  });

  it('mind.changed bumps the credited post, never the totals', () => {
    const qc = client();
    applyEvent(qc, {
      type: 'mind.changed',
      debateId: D,
      toSide: 'A',
      creditedArgumentId: ARG,
      creditedPersuadedCount: 4,
      at: new Date().toISOString(),
    });
    const page = qc.getQueryData<InfiniteData<ArgumentsPage>>(qk.arguments(D, 'A', 'top'))!;
    expect(page.pages[0]!.items[0]!.persuadedCount).toBe(4);
    expect(detail(qc).mindsChanged).toBe(0);
  });

  it('argument.created marks the argument columns stale', () => {
    const qc = client();
    applyEvent(qc, { type: 'argument.created', debateId: D, argument: {} as never });
    expect(qc.getQueryState(qk.arguments(D, 'A', 'top'))!.isInvalidated).toBe(true);
    expect(qc.getQueryState(qk.debate(D))!.isInvalidated).toBe(false);
  });

  it('argument.created for a reply also refreshes open reply threads', () => {
    const qc = client();
    qc.setQueryData(qk.replies(ARG), { pages: [], pageParams: [] });
    applyEvent(qc, { type: 'argument.created', debateId: D, argument: {} as never });
    expect(qc.getQueryState(qk.replies(ARG))!.isInvalidated).toBe(false);
    applyEvent(qc, { type: 'argument.created', debateId: D, argument: { parentId: ARG } as never });
    expect(qc.getQueryState(qk.replies(ARG))!.isInvalidated).toBe(true);
  });

  it('debate.closed flips status, sets the result, and refetches', () => {
    const qc = client();
    const result = { votesA: 1, votesB: 0, winner: 'A' as const, mindsChanged: 0, mostPersuasive: null, closedAt: 'x' };
    applyEvent(qc, { type: 'debate.closed', debateId: D, result });
    expect(detail(qc)).toMatchObject({ status: 'closed', result });
    expect(qc.getQueryState(qk.debate(D))!.isInvalidated).toBe(true);
  });

  it('ignores events for debates not in cache', () => {
    const qc = new QueryClient();
    applyEvent(qc, { type: 'counts.updated', debateId: D, counts });
    expect(qc.getQueryData(qk.debate(D))).toBeUndefined();
  });
});

describe('resolveWsUrl', () => {
  it('prefers EXPO_PUBLIC_WS_URL', () => expect(resolveWsUrl('ws://a/ws', 'http://b/v1')).toBe('ws://a/ws'));
  it('derives from the API URL', () => {
    expect(resolveWsUrl('', 'http://localhost:3000/v1')).toBe('ws://localhost:3000/v1/ws');
    expect(resolveWsUrl('', 'https://api.example.com/v1/')).toBe('wss://api.example.com/v1/ws');
  });
  it('is empty without a usable URL', () => expect(resolveWsUrl('', '')).toBe(''));
});
