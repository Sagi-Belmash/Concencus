import type { DebateCounts, Side } from '@consensus/shared';

/** The vote counts as they will read once this vote lands. */
export function withVote(counts: DebateCounts, side: Side): DebateCounts {
  return { ...counts, votesA: counts.votesA + (side === 'A' ? 1 : 0), votesB: counts.votesB + (side === 'B' ? 1 : 0) };
}
