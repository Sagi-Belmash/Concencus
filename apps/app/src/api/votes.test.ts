import { otherSide, type Argument, type DebateDetail } from '@consensus/shared';
import { describe, expect, it } from 'vitest';
import { getArguments, setHelpful } from './arguments';
import { getDebate, getFeed } from './debates';
import { setBlocked } from './trust';
import { postMindChange, postStance } from './votes';

const creditable = (p: Argument) =>
  !p.viewer.isMine && !p.viewer.credited && p.author.id !== null && p.author.username !== null;

async function findTarget(): Promise<{ debate: DebateDetail; post: Argument }> {
  const feed = await getFeed('new', null, null);
  for (const s of feed.items.filter((d) => d.status === 'open')) {
    const debate = await getDebate(s.id);
    const side = debate.myStance ? otherSide(debate.myStance) : 'B';
    const post = (await getArguments(debate.id, side, 'top')).items.find(creditable);
    if (post) return { debate, post };
  }
  throw new Error('no creditable post in fixtures');
}

describe('vote + persuasion mocks', () => {
  it('helpful needs a vote; blocked authors cannot be credited or marked', async () => {
    const { debate, post } = await findTarget();
    if (!debate.myStance) {
      await expect(setHelpful(post.id, true)).rejects.toMatchObject({ code: 'NO_STANCE' });
      await postStance(debate.id, 'A', 'k-stance');
    }
    const { id, username } = post.author;
    if (!id || !username) throw new Error('unreachable');

    await setBlocked({ ...post.author, id, username }, true);
    await expect(setHelpful(post.id, true)).rejects.toMatchObject({ code: 'BLOCKED' });
    await expect(postMindChange(debate.id, { creditedArgumentId: post.id }, 'k-mind')).rejects.toMatchObject({
      code: 'BLOCKED',
    });
  });
});
