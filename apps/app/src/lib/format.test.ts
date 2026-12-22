import { describe, expect, it } from 'vitest';
import { compactNumber, countLabel, monthYear, netMindShift, percentA, timeAgo, timeAgoLong, timeLeft, waitLabel } from './format';

describe('timeAgo', () => {
  const now = Date.UTC(2026, 0, 10, 12);
  const ago = (ms: number) => new Date(now - ms).toISOString();

  it('is short: now, minutes, hours, then days', () => {
    expect(timeAgo(ago(0), now)).toBe('just now');
    expect(timeAgo(ago(45_000), now)).toBe('just now');
    expect(timeAgo(ago(5 * 60_000), now)).toBe('5m');
    expect(timeAgo(ago(3 * 3_600_000), now)).toBe('3h');
    expect(timeAgo(ago(6 * 86_400_000), now)).toBe('6d');
  });

  it('never says a future time is in the past', () => {
    expect(timeAgo(new Date(now + 3_600_000).toISOString(), now)).toBe('just now');
  });
});

describe('compactNumber', () => {
  it('writes small numbers out', () => {
    expect(compactNumber(0)).toBe('0');
    expect(compactNumber(999)).toBe('999');
  });

  it('shortens thousands and millions', () => {
    expect(compactNumber(1000)).toBe('1.0k');
    expect(compactNumber(1500)).toBe('1.5k');
    expect(compactNumber(9500)).toBe('9.5k');
    expect(compactNumber(10_000)).toBe('10k');
    expect(compactNumber(1_234_567)).toBe('1.2M');
  });
});

describe('monthYear', () => {
  it('names the month and the year, and no day', () => {
    const text = monthYear('2026-03-05T10:00:00.000Z');
    expect(text).toContain('2026');
    expect(text).not.toContain('05');
  });
});

describe('percentA', () => {
  it('is the share of side A, rounded', () => {
    expect(percentA(3, 1)).toBe(75);
    expect(percentA(1, 2)).toBe(33);
    expect(percentA(1, 0)).toBe(100);
  });

  it('sits level with no votes to count', () => {
    expect(percentA(0, 0)).toBe(50);
  });
});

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

describe('waitLabel', () => {
  it('counts a wait under an hour in minutes, and rounds up', () => {
    expect(waitLabel(20 * 60_000)).toBe('20m');
    expect(waitLabel(20 * 60_000 + 1)).toBe('21m');
    expect(waitLabel(1_000)).toBe('1m');
  });

  it('counts an hour or more in hours', () => {
    expect(waitLabel(60 * 60_000)).toBe('1h');
    expect(waitLabel(23 * 3_600_000 + 1)).toBe('24h');
  });
});
