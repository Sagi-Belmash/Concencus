import type { DebateDetail } from '@consensus/shared';

/** An open debate keeps its arguments from anyone who has not yet picked a side, so nobody answers with the room. */
export function mustVoteToRead(debate: Pick<DebateDetail, 'status' | 'myStance'>): boolean {
  return debate.status === 'open' && debate.myStance === null;
}

/** What the gate says, wherever it is shown. */
export function answerFirstText(argumentCount: number): string {
  return argumentCount > 0
    ? `Pick a side and all ${argumentCount.toLocaleString()} arguments open up. They stay hidden so nobody answers with the room.`
    : 'Pick a side to open the debate. Arguments stay hidden until you do, so nobody answers with the room.';
}
