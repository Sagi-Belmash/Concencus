import { describe, expect, it } from 'vitest';
import { statusLabel } from './status';

const NOW = Date.parse('2026-01-01T00:00:00Z');
const inHours = (h: number) => new Date(NOW + h * 3_600_000).toISOString();

describe('statusLabel', () => {
  it('shows closed/locked status first', () => {
    expect(statusLabel({ status: 'closed', endsAt: inHours(5) }, NOW)).toBe('Closed');
    expect(statusLabel({ status: 'locked', endsAt: null }, NOW)).toBe('Locked');
  });
  it('is null for open debates without an end', () => {
    expect(statusLabel({ status: 'open', endsAt: null }, NOW)).toBeNull();
  });
  it('counts down in hours then days', () => {
    expect(statusLabel({ status: 'open', endsAt: inHours(0.5) }, NOW)).toBe('Ends in <1h');
    expect(statusLabel({ status: 'open', endsAt: inHours(5) }, NOW)).toBe('Ends in 5h');
    expect(statusLabel({ status: 'open', endsAt: inHours(36) }, NOW)).toBe('Ends in 36h');
    expect(statusLabel({ status: 'open', endsAt: inHours(48) }, NOW)).toBe('Ends in 2d');
    expect(statusLabel({ status: 'open', endsAt: inHours(70) }, NOW)).toBe('Ends in 3d');
    expect(statusLabel({ status: 'open', endsAt: inHours(-1) }, NOW)).toBe('Closed');
  });
});
