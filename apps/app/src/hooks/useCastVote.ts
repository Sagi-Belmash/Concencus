import type { FeedPage, Me, Side } from '@consensus/shared';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useRef } from 'react';
import { newIdempotencyKey } from '../api/client';
import { qk } from '../api/queryKeys';
import { useRequireAuth } from '../auth';
import { recordVote, type VoteDebate } from '../lib/votes';
import { withVote } from '../lib/withVote';
import { useVote } from './useVote';

/**
 * Casting a first vote, from the feed or the debate page.
 *
 * Holds the one idempotency key per attempt, asks for a sign-in first, and
 * keeps the side on show from the moment the hold ends until the server has
 * answered, so the tile never falls back to "open" while the vote is in flight.
 */
export function useCastVote(debate: VoteDebate) {
  const vote = useVote(debate.id);
  const qc = useQueryClient();
  const requireAuth = useRequireAuth();
  const attempt = useRef<{ side: Side; key: string } | null>(null);

  /** Sends the vote, or opens sign-in first. One that fails shows only as the tile going back to open. */
  const cast = (side: Side) => {
    if (!requireAuth()) return;
    // A second try at the same side reuses its key, so the server sees one vote.
    if (attempt.current?.side !== side) attempt.current = { side, key: newIdempotencyKey() };
    vote.reset();
    vote.mutate(
      { side, idempotencyKey: attempt.current.key },
      {
        onSuccess: () => {
          attempt.current = null;
          // A feed row shows the viewer's side from their own votes, so the new one goes in
          // front of them now. The refetch that follows brings the server's list in its place.
          qc.setQueryData<Me>(qk.me, (me) => (me ? recordVote(me, debate, side) : me));
          // The feed's own copy of the counts gets the vote too. Without it, a row that now reads
          // the viewer's side would fall back to the counts from before it until the refetch landed.
          qc.setQueriesData<InfiniteData<FeedPage>>({ queryKey: qk.feedAll }, (data) =>
            data
              ? {
                  ...data,
                  pages: data.pages.map((page) => ({
                    ...page,
                    items: page.items.map((item) => (item.id === debate.id ? { ...item, counts: withVote(item.counts, side) } : item)),
                  })),
                }
              : data,
          );
        },
      },
    );
  };

  const pendingSide = vote.isPending ? (vote.variables?.side ?? null) : null;
  return {
    cast,
    /** The side just voted for, before the server has confirmed it. */
    optimistic: pendingSide,
  };
}
