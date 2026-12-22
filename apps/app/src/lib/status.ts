import type { DebateDetail, DebateSummary } from '@consensus/shared';

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

/** One wording for feed and debate page: "Closed", "Locked", "5h left", "3 days left". */
export function statusLabel(d: Pick<DebateSummary, 'status' | 'endsAt'>, now: number = Date.now()): string | null {
  if (d.status === 'closed') return 'Closed';
  if (d.status === 'locked') return 'Locked';
  if (!d.endsAt) return null;
  const left = new Date(d.endsAt).getTime() - now;
  if (left <= 0) return 'Closed';
  if (left < HOUR_MS) return '<1h left';
  const hours = Math.ceil(left / HOUR_MS);
  if (hours < 48) return `${hours}h left`;
  const days = Math.ceil(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} left`;
}

/** "ran for 7 days": how long a finished debate stayed open, from creation to its close. */
export function ranForLabel(d: Pick<DebateDetail, 'createdAt' | 'endsAt' | 'result'>): string | null {
  const end = d.result?.closedAt ?? d.endsAt;
  if (!end) return null;
  const days = Math.max(1, Math.ceil((new Date(end).getTime() - new Date(d.createdAt).getTime()) / DAY_MS));
  return `ran for ${days} day${days === 1 ? '' : 's'}`;
}
