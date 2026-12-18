import type { DebateSummary } from '@consensus/shared';

const HOUR_MS = 3_600_000;

export function statusLabel(d: Pick<DebateSummary, 'status' | 'endsAt'>, now: number = Date.now()): string | null {
  if (d.status === 'closed') return 'Closed';
  if (d.status === 'locked') return 'Locked';
  if (!d.endsAt) return null;
  const left = new Date(d.endsAt).getTime() - now;
  if (left <= 0) return 'Closed';
  if (left < HOUR_MS) return 'Ends in <1h';
  if (left < 24 * HOUR_MS) return `Ends in ${Math.round(left / HOUR_MS)}h`;
  return `Ends in ${Math.round(left / (24 * HOUR_MS))}d`;
}
