import { describe, expect, it } from 'vitest';
import { countLabel, netMindShift } from './format';

describe('netMindShift', () => {
  it('is the difference, toward the side that gained', () => {
    expect(netMindShift(7, 3)).toEqual({ net: 4, toward: 'A' });
    expect(netMindShift(2, 5)).toEqual({ net: 3, toward: 'B' });
  });

  it('has no direction when even', () => {
    expect(netMindShift(4, 4)).toEqual({ net: 0, toward: null });
  });
});

describe('countLabel', () => {
  it('pluralises', () => {
    expect(countLabel(1, 'vote', 'votes')).toBe('1 vote');
    expect(countLabel(0, 'vote', 'votes')).toBe('0 votes');
    expect(countLabel(1500, 'vote', 'votes')).toBe('1.5k votes');
  });
});
