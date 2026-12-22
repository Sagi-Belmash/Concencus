import { describe, expect, it } from 'vitest';
import { ranForLabel, statusLabel } from './status';

const NOW = Date.parse('2026-01-01T00:00:00Z');
const HOUR = 3_600_000;
const inHours = (h: number) => new Date(NOW + h * HOUR).toISOString();

describe('statusLabel', () => {
  it('shows closed/locked status first', () => {
    expect(statusLabel({ status: 'closed', endsAt: inHours(5) }, NOW)).toBe('Closed');
    expect(statusLabel({ status: 'locked', endsAt: null }, NOW)).toBe('Locked');
  });
  it('is null for open debates without an end', () => {
    expect(statusLabel({ status: 'open', endsAt: null }, NOW)).toBeNull();
  });
  it('counts down in hours then days', () => {
    expect(statusLabel({ status: 'open', endsAt: inHours(0.5) }, NOW)).toBe('<1h left');
    expect(statusLabel({ status: 'open', endsAt: inHours(5) }, NOW)).toBe('5h left');
    expect(statusLabel({ status: 'open', endsAt: inHours(36) }, NOW)).toBe('36h left');
    expect(statusLabel({ status: 'open', endsAt: inHours(48) }, NOW)).toBe('2 days left');
    expect(statusLabel({ status: 'open', endsAt: inHours(24) }, NOW)).toBe('24h left');
    expect(statusLabel({ status: 'open', endsAt: inHours(70) }, NOW)).toBe('3 days left');
    expect(statusLabel({ status: 'open', endsAt: inHours(-1) }, NOW)).toBe('Closed');
  });
});

describe('ranForLabel', () => {
  const createdAt = new Date(NOW - 7 * 24 * HOUR).toISOString();

  it('is how long a finished debate stayed open, by its close', () => {
    const result = { closedAt: inHours(0) } as never;
    expect(ranForLabel({ createdAt, endsAt: inHours(-24), result })).toBe('ran for 7 days');
  });

  it('falls back to the planned end, and never says less than a day', () => {
    expect(ranForLabel({ createdAt, endsAt: createdAt, result: null })).toBe('ran for 1 day');
  });

  it('is nothing without an end', () => {
    expect(ranForLabel({ createdAt, endsAt: null, result: null })).toBeNull();
  });
});
