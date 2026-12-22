import type { DebateSummary, Me, Side } from '@consensus/shared';

/** What is needed to say, in the viewer's own list of votes, which debate one was on. */
export type VoteDebate = Pick<DebateSummary, 'id' | 'title' | 'sideALabel' | 'sideBLabel'>;

/**
 * The viewer after a vote on a debate. A viewer holds one stance per debate,
 * so the new vote replaces any earlier one on it, and the newest comes first.
 */
export function recordVote(me: Me, debate: VoteDebate, side: Side): Me {
  const vote = { debateId: debate.id, debateTitle: debate.title, side, sideLabel: side === 'A' ? debate.sideALabel : debate.sideBLabel };
  return { ...me, votes: [vote, ...me.votes.filter((v) => v.debateId !== debate.id)] };
}
