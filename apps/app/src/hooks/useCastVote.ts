import type { Side } from '@consensus/shared';
import { useRef } from 'react';
import { newIdempotencyKey } from '../api/client';
import { errorText } from '../api/errors';
import { useRequireAuth } from '../auth';
import { toast } from '../ui/Toast';
import { useVote } from './useVote';

/**
 * Casting a first vote, from the feed or the debate page.
 *
 * Holds the one idempotency key per attempt, asks for a sign-in first, and
 * keeps the side on show from the moment the hold ends until the server has
 * answered, so the tile never falls back to "open" while the vote is in flight.
 */
export function useCastVote(debateId: string) {
  const vote = useVote(debateId);
  const requireAuth = useRequireAuth();
  const attempt = useRef<{ side: Side; key: string } | null>(null);

  /** True when the vote went out; false when it opened sign-in instead. */
  const cast = (side: Side): boolean => {
    if (!requireAuth()) return false;
    // A second try at the same side reuses its key, so the server sees one vote.
    if (attempt.current?.side !== side) attempt.current = { side, key: newIdempotencyKey() };
    vote.reset();
    vote.mutate(
      { side, idempotencyKey: attempt.current.key },
      {
        onSuccess: () => {
          attempt.current = null;
        },
        onError: (error) => toast(errorText(error)),
      },
    );
    return true;
  };

  const pendingSide = vote.isPending ? (vote.variables?.side ?? null) : null;
  return {
    cast,
    /** The side just voted for, before the server has confirmed it. */
    optimistic: pendingSide,
  };
}
