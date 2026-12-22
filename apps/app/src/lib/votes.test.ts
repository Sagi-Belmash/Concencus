import type { Me } from '@consensus/shared';
import { describe, expect, it } from 'vitest';
import { recordVote } from './votes';

const me = {
  id: 'u1',
  username: 'maya',
  displayName: 'Maya',
  email: null,
  avatarUrl: null,
  bio: null,
  role: 'user',
  status: 'active',
  showVotes: true,
  createdAt: '2026-12-01T10:00:00.000Z',
  stats: { mindsChanged: 3, arguments: 5, replies: 2, debatesCreated: 4, helpfulGiven: 10, helpfulReceived: 7 },
  badges: [],
  debatesCreatedToday: 1,
  votes: [{ debateId: 'd-old', debateTitle: 'Tabs or spaces?', side: 'A', sideLabel: 'Tabs' }],
  blockedUsers: [],
} as unknown as Me;

describe('recordVote', () => {
  it('puts the new vote in front of the list', () => {
    const next = recordVote(me, { id: 'd-1', title: 'Remote work?', sideALabel: 'Remote', sideBLabel: 'Office' }, 'B');
    expect(next.votes[0]).toEqual({ debateId: 'd-1', debateTitle: 'Remote work?', side: 'B', sideLabel: 'Office' });
    expect(next.votes).toHaveLength(2);
  });

  it('replaces the vote already there for that debate', () => {
    const next = recordVote(me, { id: 'd-old', title: 'Tabs or spaces?', sideALabel: 'Tabs', sideBLabel: 'Spaces' }, 'B');
    expect(next.votes).toEqual([{ debateId: 'd-old', debateTitle: 'Tabs or spaces?', side: 'B', sideLabel: 'Spaces' }]);
  });

  it('does not touch the viewer it was given', () => {
    recordVote(me, { id: 'd-1', title: 'Remote work?', sideALabel: 'Remote', sideBLabel: 'Office' }, 'A');
    expect(me.votes).toHaveLength(1);
  });
});
