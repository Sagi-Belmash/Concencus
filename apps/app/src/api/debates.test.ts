import { DAILY_DEBATE_LIMIT, EDIT_WINDOW_MS } from '@consensus/shared';
import { describe, expect, it } from 'vitest';
import { createDebate, getDebate, getFeed, patchDebate } from './debates';
import { mockDb } from './mock/db';
import { getTags } from './tags';

const body = (n: number) => ({
  title: `Mock debate number ${n}`,
  sideALabel: 'Yes',
  sideBLabel: 'No',
  categoryId: 1,
  endsIn: '3d' as const,
  tags: [] as string[],
});

describe('mock debates API', () => {
  it('creates debates, shows them in the feed, and enforces the daily limit', async () => {
    mockDb.putMe({ ...mockDb.getMe(), debatesCreatedToday: 0 });
    const d = await createDebate(body(1));
    expect(d.isMine).toBe(true);
    expect(d.endsAt).not.toBeNull();
    expect((await getFeed('new', null, null)).items[0]?.id).toBe(d.id);
    expect((await getDebate(d.id)).title).toBe(d.title);

    for (let i = 2; i <= DAILY_DEBATE_LIMIT; i++) await createDebate(body(i));
    await expect(createDebate(body(99))).rejects.toMatchObject({ code: 'DAILY_LIMIT' });
  });

  it('edits within the window and rejects after it', async () => {
    mockDb.putMe({ ...mockDb.getMe(), debatesCreatedToday: 0 });
    const d = await createDebate(body(5));
    const edited = await patchDebate(d.id, { title: 'Edited title here' });
    expect(edited.title).toBe('Edited title here');
    expect(edited.editedAt).not.toBeNull();

    mockDb.putDebate({ ...edited, editableUntil: new Date(Date.now() - EDIT_WINDOW_MS).toISOString() });
    await expect(patchDebate(d.id, { title: 'Too late now' })).rejects.toMatchObject({ code: 'EDIT_WINDOW_PASSED' });
  });

  it('filters the feed by tag, including debates created in mock mode', async () => {
    const cooking = await getFeed('new', null, 'cooking');
    expect(cooking.items.length).toBeGreaterThan(1);
    expect(cooking.items.every((d) => d.tags.includes('cooking'))).toBe(true);

    mockDb.putMe({ ...mockDb.getMe(), debatesCreatedToday: 0 });
    const d = await createDebate({ ...body(7), tags: ['פיצה'] });
    expect((await getFeed('new', null, 'פיצה')).items.map((x) => x.id)).toEqual([d.id]);
    expect((await getFeed('new', null, 'cooking')).items.some((x) => x.id === d.id)).toBe(false);

    const edited = await patchDebate(d.id, { tags: ['soup'] });
    expect(edited.tags).toEqual(['soup']);
    expect((await getFeed('new', null, 'soup')).items.some((x) => x.id === d.id)).toBe(true);
  });

  it('autocompletes tags by prefix and lists popular ones', async () => {
    const co = await getTags('co');
    expect(co.items.map((t) => t.name)).toEqual(['cooking', 'coding']);
    expect(co.items[0]?.debateCount).toBe(3);
    expect((await getTags('')).items.length).toBeGreaterThan(0);
  });
});
