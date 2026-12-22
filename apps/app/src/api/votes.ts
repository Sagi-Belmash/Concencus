import type { DebateDetail, MindChangeResponse, Side, StanceResponse } from '@consensus/shared';
import { MIND_CHANGE_COOLDOWN_MS, otherSide } from '@consensus/shared';
import { recordVote } from '../lib/votes';
import { api } from './client';
import { USE_MOCKS } from './config';
import { mockDb } from './mock/db';
import { fail, respond } from './mock/respond';

export function assertWritable(d: DebateDetail): void {
  if (d.status === 'closed' || (d.endsAt !== null && new Date(d.endsAt).getTime() <= Date.now())) {
    fail('DEBATE_CLOSED');
  }
  if (d.status === 'locked' || d.status === 'removed') fail('DEBATE_LOCKED');
}

function mockStance(debateId: string, side: Side): StanceResponse | null {
  const d = mockDb.getDebate(debateId);
  if (!d) return null;
  assertWritable(d);
  if (d.myStance) fail('ALREADY_VOTED');
  const counts = {
    ...d.counts,
    votesA: d.counts.votesA + (side === 'A' ? 1 : 0),
    votesB: d.counts.votesB + (side === 'B' ? 1 : 0),
  };
  mockDb.putDebate({ ...d, myStance: side, counts, labelsLocked: true });
  // The server lists the vote under the viewer too; the feed reads the side from there.
  mockDb.putMe(recordVote(mockDb.getMe(), d, side));
  return { debateId, myStance: side, counts };
}

export function postStance(debateId: string, side: Side, idempotencyKey: string): Promise<StanceResponse> {
  if (USE_MOCKS) return respond(() => mockStance(debateId, side));
  return api('POST', `/debates/${debateId}/stance`, { body: { side }, idempotencyKey });
}

function mockMindChange(debateId: string, creditedArgumentId: string): MindChangeResponse | null {
  const d = mockDb.getDebate(debateId);
  const post = mockDb.getPost(creditedArgumentId);
  if (!d || !post || post.debateId !== debateId) return null;
  assertWritable(d);
  const from = d.myStance;
  if (!from) return fail('NO_STANCE');
  if (post.viewer.isMine) fail('CANNOT_CREDIT_OWN');
  if (mockDb.isBlocked(post.author.id)) fail('BLOCKED');
  if (post.viewer.credited) fail('ALREADY_CREDITED');
  const to = otherSide(from);
  if (post.authorSide !== to) fail('WRONG_SIDE_CREDIT');
  if (d.nextMindChangeAt && new Date(d.nextMindChangeAt).getTime() > Date.now()) fail('COOLDOWN_ACTIVE');

  const counts = {
    ...d.counts,
    votesA: d.counts.votesA + (to === 'A' ? 1 : -1),
    votesB: d.counts.votesB + (to === 'B' ? 1 : -1),
    changesToA: d.counts.changesToA + (to === 'A' ? 1 : 0),
    changesToB: d.counts.changesToB + (to === 'B' ? 1 : 0),
  };
  const nextMindChangeAt = new Date(Date.now() + MIND_CHANGE_COOLDOWN_MS).toISOString();
  mockDb.putDebate({ ...d, myStance: to, counts, mindsChanged: d.mindsChanged + 1, nextMindChangeAt });
  const persuadedCount = post.persuadedCount + 1;
  mockDb.putPost({ ...post, persuadedCount, viewer: { ...post.viewer, credited: true } });
  const me = mockDb.getMe();
  mockDb.putMe({ ...recordVote(me, d, to), stats: { ...me.stats, mindsChanged: me.stats.mindsChanged + 1 } });
  return {
    debateId,
    fromSide: from,
    myStance: to,
    counts,
    creditedArgumentId,
    creditedPersuadedCount: persuadedCount,
    nextMindChangeAt,
  };
}

export function postMindChange(
  debateId: string,
  body: { creditedArgumentId: string; note?: string },
  idempotencyKey: string,
): Promise<MindChangeResponse> {
  if (USE_MOCKS) return respond(() => mockMindChange(debateId, body.creditedArgumentId));
  return api('POST', `/debates/${debateId}/mind-change`, { body, idempotencyKey });
}
