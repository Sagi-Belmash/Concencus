import { describe, expect, it } from 'vitest';
import { setBlocked } from './trust';
import { deleteMe, getMe, getProfile, patchMe } from './users';

describe('users + trust mocks', () => {
  it('patchMe persists showVotes', async () => {
    const before = await getMe();
    await patchMe({ showVotes: !before.showVotes });
    expect((await getMe()).showVotes).toBe(!before.showVotes);
  });

  it('block/unblock updates blockedUsers and profile.blockedByMe', async () => {
    const me = await getMe();
    const target = me.blockedUsers[0];
    expect(target).toBeDefined();
    await setBlocked(target, false);
    expect((await getMe()).blockedUsers.some((b) => b.id === target.id)).toBe(false);
    expect((await getProfile(target.username)).blockedByMe).toBe(false);
    await setBlocked(target, true);
    expect((await getProfile(target.username)).blockedByMe).toBe(true);
  });

  it('getMe fails after deleteMe', async () => {
    await deleteMe();
    await expect(getMe()).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });
});
