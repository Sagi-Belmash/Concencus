import type { Side } from '@consensus/shared';
import { useMemo } from 'react';
import { useMe } from './useMe';

/**
 * The viewer's side on every debate they have voted on, by debate id. Empty
 * when signed out. The feed list itself does not say who voted where, so rows
 * read it from the viewer's own votes instead of asking once per row.
 */
export function useMyStances(): Record<string, Side> {
  const votes = useMe().data?.votes;
  return useMemo(() => Object.fromEntries((votes ?? []).map((vote) => [vote.debateId, vote.side])), [votes]);
}
