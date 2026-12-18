import { describe, expect, it } from 'vitest';
import {
  createDebateBodySchema,
  feedQuerySchema,
  MAX_TAGS_PER_DEBATE,
  patchDebateBodySchema,
  TAG_MESSAGES,
  tagSchema,
  tagsQuerySchema,
  tagsResponseSchema,
  tagsSchema,
} from '../src';
import { content, mockFeed, mockTags } from '../src/mocks';

const firstMessage = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.error?.issues[0]?.message;

describe('tagSchema', () => {
  it('normalises: trim, drop #, lowercase, NFC', () => {
    expect(tagSchema.parse('#Pizza ')).toBe('pizza');
    expect(tagSchema.parse('  4-Day_Week')).toBe('4-day_week');
    // "é" as e + combining accent → single code point
    expect(tagSchema.parse('Cafe\u0301')).toBe('caf\u00e9');
  });

  it('allows Unicode letters (Hebrew)', () => {
    expect(tagSchema.parse('#בישול')).toBe('בישול');
  });

  it('rejects bad characters with a friendly message', () => {
    for (const bad of ['pizza!', 'two words', '-pizza', '_x1', '##pizza', 'a/b'])
      expect(firstMessage(tagSchema.safeParse(bad)), bad).toBe(TAG_MESSAGES.chars);
  });

  it('rejects bad lengths with a friendly message', () => {
    for (const bad of ['', '#', 'a', '#a', 'x'.repeat(25)])
      expect(firstMessage(tagSchema.safeParse(bad)), bad).toBe(TAG_MESSAGES.length);
    expect(tagSchema.parse('x'.repeat(24))).toHaveLength(24);
    expect(TAG_MESSAGES.length).toBe('2–24 characters');
    expect(TAG_MESSAGES.chars).toBe('Tags use letters, digits, - or _');
  });
});

describe('tagsSchema', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => `tag${i}`);

  it('removes duplicates after normalising, keeping first order', () => {
    expect(tagsSchema.parse(['#Pizza', 'pizza', 'FOOD', ' pizza '])).toEqual(['pizza', 'food']);
  });

  it(`allows ${MAX_TAGS_PER_DEBATE}, refuses more`, () => {
    expect(tagsSchema.parse(many(MAX_TAGS_PER_DEBATE))).toHaveLength(MAX_TAGS_PER_DEBATE);
    expect(firstMessage(tagsSchema.safeParse(many(MAX_TAGS_PER_DEBATE + 1)))).toBe('Max 10 tags');
  });

  it('counts after removing duplicates', () => {
    expect(tagsSchema.parse([...many(MAX_TAGS_PER_DEBATE), 'tag0', '#TAG1'])).toHaveLength(MAX_TAGS_PER_DEBATE);
  });

  it('reports the bad tag at its index', () => {
    const r = tagsSchema.safeParse(['ok', 'no way']);
    expect(r.error?.issues[0]?.path).toEqual([1]);
  });
});

describe('tags in debate bodies and the feed query', () => {
  const body = { title: 'Is cereal soup?', sideALabel: 'Yes', sideBLabel: 'No', categoryId: 6 };

  it('create: defaults to [] and normalises', () => {
    expect(createDebateBodySchema.parse(body).tags).toEqual([]);
    expect(createDebateBodySchema.parse({ ...body, tags: ['#Food', 'food', 'Soup'] }).tags).toEqual(['food', 'soup']);
    expect(createDebateBodySchema.safeParse({ ...body, tags: ['x'] }).error?.issues[0]?.path).toEqual(['tags', 0]);
  });

  it('patch: tags alone is a valid update; [] clears', () => {
    expect(patchDebateBodySchema.parse({ tags: ['#A1'] })).toEqual({ tags: ['a1'] });
    expect(patchDebateBodySchema.parse({ tags: [] })).toEqual({ tags: [] });
    expect(patchDebateBodySchema.parse({ title: 'x?' }).tags).toBeUndefined();
  });

  it('feed: tag is normalised and optional', () => {
    expect(feedQuerySchema.parse({ tag: '#Pizza' }).tag).toBe('pizza');
    expect(feedQuerySchema.parse({}).tag).toBeUndefined();
    expect(feedQuerySchema.safeParse({ tag: 'no way' }).success).toBe(false);
  });

  it('/tags query: q normalised, limit default 10, max 20', () => {
    expect(tagsQuerySchema.parse({ q: '#Pi' })).toEqual({ q: 'pi', limit: 10 });
    expect(tagsQuerySchema.parse({ limit: '20' }).limit).toBe(20);
    expect(tagsQuerySchema.safeParse({ limit: '21' }).success).toBe(false);
  });
});

describe('tag mocks', () => {
  it('every demo debate has 1–3 valid, sorted tags', () => {
    for (const d of content.DEBATES) {
      expect(d.tags.length).toBeGreaterThanOrEqual(1);
      expect(d.tags.length).toBeLessThanOrEqual(3);
      expect(tagsSchema.parse(d.tags)).toEqual([...d.tags].sort());
    }
  });

  it('feed filters by tag, and combines with category', () => {
    const cooking = mockFeed('new', undefined, 'cooking').items;
    expect(cooking.length).toBeGreaterThan(1);
    expect(cooking.every((x) => x.tags.includes('cooking'))).toBe(true);
    expect(mockFeed('new', 'food', 'pizza').items.map((x) => x.title)).toEqual(['Does pineapple belong on pizza?']);
    expect(mockFeed('new', 'tech', 'pizza').items).toEqual([]);
  });

  it('mockTags: popular first, prefix match, limit', () => {
    const popular = tagsResponseSchema.parse(mockTags()).items;
    expect(popular[0]).toEqual({ name: 'cooking', debateCount: 3 });
    expect(popular).toHaveLength(10);
    expect(mockTags('pi').items.map((t) => t.name)).toEqual(['pineapple', 'pizza']);
    expect(mockTags(undefined, 2).items).toHaveLength(2);
  });
});
