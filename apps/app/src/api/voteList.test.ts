import { otherSide, type Argument, type DebateDetail } from '@consensus/shared';
import { describe, expect, it } from 'vitest';
import { getArguments } from './arguments';
import { getDebate, getFeed } from './debates';
import { getMe } from './users';
import { postMindChange, postStance } from './votes';

const creditable = (p: Argument) =>
  !p.viewer.isMine && !p.viewer.credited && p.author.id !== null && p.author.username !== null;

/** An open debate nobody has voted on, with an argument on side B that the viewer could credit. */
async function freshDebate(): Promise<{ debate: DebateDetail; post: Argument }> {
  const feed = await getFeed('new', null, null);
  for (const s of feed.items.filter((d) => d.status === 'open')) {
    const debate = await getDebate(s.id);
    if (debate.myStance) continue;
    const post = (await getArguments(debate.id, 'B', 'top')).items.find(creditable);
    if (post) return { debate, post };
  }
  throw new Error('no unvoted debate with a creditable post in fixtures');
}

describe('the viewer’s own votes in the mock', () => {
  it('a vote cast is listed under the viewer at once, as the feed reads it', async () => {
    const { debate } = await freshDebate();
    await postStance(debate.id, 'A', 'k-listed');
    const vote = (await getMe()).votes.find((v) => v.debateId === debate.id);
    expect(vote).toMatchObject({ debateId: debate.id, debateTitle: debate.title, side: 'A', sideLabel: debate.sideALabel });
  });

  it('a change of mind moves that vote to the other side', async () => {
    const { debate, post } = await freshDebate();
    await postStance(debate.id, otherSide(post.authorSide), 'k-move');
    await postMindChange(debate.id, { creditedArgumentId: post.id }, 'k-move-2');
    expect((await getMe()).votes.find((v) => v.debateId === debate.id)?.side).toBe(post.authorSide);
  });
});
