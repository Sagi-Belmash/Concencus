import type { DebateSummary } from '@consensus/shared';

const HOUR_MS = 3_600_000;

/** One wording for feed and debate page: "Closed", "Locked", "Ends in 36h", "Ends in 3d". */
export function statusLabel(d: Pick<DebateSummary, 'status' | 'endsAt'>, now: number = Date.now()): string | null {
  if (d.status === 'closed') return 'Closed';
  if (d.status === 'locked') return 'Locked';
  if (!d.endsAt) return null;
  const left = new Date(d.endsAt).getTime() - now;
  if (left <= 0) return 'Closed';
  if (left < HOUR_MS) return 'Ends in <1h';
  const hours = Math.ceil(left / HOUR_MS);
  if (hours < 48) return `Ends in ${hours}h`;
  return `Ends in ${Math.ceil(hours / 24)}d`;
}
