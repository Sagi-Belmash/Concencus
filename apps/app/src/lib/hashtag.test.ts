import { MAX_TAGS_PER_DEBATE, TAG_MESSAGES, type Category } from '@consensus/shared';
import { describe, expect, it } from 'vitest';
import { addTags, hashtag, matchCategories, parseTag, splitTagInput, tagPrefix } from './hashtag';

const cats: Category[] = [
  { id: 1, slug: 'food-drink', name: 'Food & Drink' },
  { id: 2, slug: 'tech', name: 'Tech' },
  { id: 3, slug: 'sports', name: 'Sports' },
];

describe('hashtag', () => {
  it('lowercases and drops spaces and punctuation', () => {
    expect(hashtag('Food & Drink')).toBe('#fooddrink');
    expect(hashtag('Tech')).toBe('#tech');
  });
});

describe('matchCategories', () => {
  it('returns all for an empty or bare # query', () => {
    expect(matchCategories('', cats)).toHaveLength(3);
    expect(matchCategories('#', cats)).toHaveLength(3);
  });

  it('ignores the leading # and puts prefix matches first', () => {
    expect(matchCategories('#t', cats).map((c) => c.id)).toEqual([2, 3]);
    expect(matchCategories('drink', cats).map((c) => c.id)).toEqual([1]);
  });

  it('returns nothing when no tag matches', () => {
    expect(matchCategories('#zzz', cats)).toEqual([]);
  });
});

describe('parseTag', () => {
  it('normalises with the shared rules', () => {
    expect(parseTag('#Pizza')).toEqual({ tag: 'pizza' });
    expect(parseTag(' ai-art ')).toEqual({ tag: 'ai-art' });
    expect(parseTag('#פיצה')).toEqual({ tag: 'פיצה' });
  });

  it('returns the friendly message for bad tags', () => {
    expect(parseTag('#a').error).toBeTruthy();
    expect(parseTag('no way!').error).toBeTruthy();
  });
});

describe('tagPrefix', () => {
  it('drops # and lowercases', () => {
    expect(tagPrefix(' #Piz')).toBe('piz');
    expect(tagPrefix('#')).toBe('');
  });
});

describe('splitTagInput', () => {
  it('keeps the unfinished part', () => {
    expect(splitTagInput('#pizza')).toEqual({ done: [], rest: '#pizza' });
    expect(splitTagInput('#pizza ')).toEqual({ done: ['#pizza'], rest: '' });
    expect(splitTagInput('a, b c')).toEqual({ done: ['a', 'b'], rest: 'c' });
    expect(splitTagInput('# ')).toEqual({ done: [], rest: '' });
  });
});

describe('addTags', () => {
  it('normalises, dedupes and caps', () => {
    expect(addTags(['pizza'], ['#Pizza', '#food'])).toEqual({ tags: ['pizza', 'food'] });
    const full = Array.from({ length: MAX_TAGS_PER_DEBATE - 1 }, (_, i) => `t${i}`);
    expect(addTags(full, ['last', 'over'])).toEqual({ tags: [...full, 'last'], error: TAG_MESSAGES.tooMany, failed: 'over' });
  });

  it('stops at the first invalid tag and reports it', () => {
    const r = addTags([], ['ok', 'x', 'fine']);
    expect(r.tags).toEqual(['ok']);
    expect(r.failed).toBe('x');
    expect(r.error).toBeTruthy();
  });
});
