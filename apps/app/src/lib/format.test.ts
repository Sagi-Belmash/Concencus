import { describe, expect, it } from 'vitest';
import { countLabel, netMindShift, timeAgoLong, timeLeft } from './format';

describe('timeAgoLong', () => {
  const now = Date.UTC(2026, 0, 10, 12);
  const ago = (ms: number) => new Date(now - ms).toISOString();

  it('reads as prose and pluralises', () => {
    expect(timeAgoLong(ago(0), now)).toBe('just now');
    expect(timeAgoLong(ago(60_000), now)).toBe('1 minute ago');
    expect(timeAgoLong(ago(5 * 60_000), now)).toBe('5 minutes ago');
    expect(timeAgoLong(ago(3 * 3_600_000), now)).toBe('3 hours ago');
    expect(timeAgoLong(ago(6 * 86_400_000), now)).toBe('6 days ago');
  });
});

describe('timeLeft', () => {
  const now = Date.UTC(2026, 0, 10, 12);
  const ahead = (ms: number) => new Date(now + ms).toISOString();

  it('counts up to the deadline and gives up once it has passed', () => {
    expect(timeLeft(ahead(3 * 3_600_000), now)).toBe('3h left');
    expect(timeLeft(ahead(20 * 60_000), now)).toBe('1h left');
    expect(timeLeft(ahead(3 * 86_400_000), now)).toBe('3d left');
    expect(timeLeft(ahead(-1), now)).toBeNull();
    expect(timeLeft(null, now)).toBeNull();
  });
});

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
