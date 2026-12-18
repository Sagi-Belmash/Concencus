import type { Category } from '@consensus/shared';
import { describe, expect, it } from 'vitest';
import { hashtag, matchCategories } from './hashtag';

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
