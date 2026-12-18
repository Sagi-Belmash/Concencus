import { describe, expect, it } from 'vitest';
import { addDays, endOptionFor, endsAtFor, monthGrid } from './endDate';

const now = new Date(2026, 11, 18, 21, 30);

describe('endOptionFor', () => {
  it('maps exact preset days to that preset', () => {
    expect(endOptionFor(addDays(now, 1), now)).toBe('1d');
    expect(endOptionFor(addDays(now, 3), now)).toBe('3d');
    expect(endOptionFor(addDays(now, 7), now)).toBe('7d');
    expect(endOptionFor(addDays(now, 30), now)).toBe('30d');
  });

  it('rounds up to the next preset in between', () => {
    expect(endOptionFor(addDays(now, 2), now)).toBe('3d');
    expect(endOptionFor(addDays(now, 5), now)).toBe('7d');
    expect(endOptionFor(addDays(now, 8), now)).toBe('30d');
  });
});

describe('endsAtFor', () => {
  it('is null with no end and now + preset otherwise', () => {
    expect(endsAtFor('none', now)).toBeNull();
    expect(endsAtFor('3d', now)?.getTime()).toBe(now.getTime() + 3 * 86_400_000);
  });
});

describe('monthGrid', () => {
  it('pads to whole Sunday-first weeks', () => {
    const grid = monthGrid(2026, 11);
    expect(grid.length % 7).toBe(0);
    expect(grid.slice(0, 2)).toEqual([null, null]);
    expect(grid[2]?.getDate()).toBe(1);
    expect(grid.filter(Boolean)).toHaveLength(31);
  });
});
