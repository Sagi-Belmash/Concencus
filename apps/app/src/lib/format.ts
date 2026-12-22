export function timeAgo(iso: string, now: number = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d`;
  return new Date(iso).toLocaleDateString();
}

export function compactNumber(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k`;
  return `${(n / 1_000_000).toFixed(1)}M`;
}

/** "March 2026": the month something began. */
export function monthYear(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

/** "1 vote", "12 votes", "1.2k votes". */
export function countLabel(n: number, one: string, many: string): string {
  return `${compactNumber(n)} ${n === 1 ? one : many}`;
}

export function percentA(votesA: number, votesB: number): number {
  const total = votesA + votesB;
  return total === 0 ? 50 : Math.round((votesA / total) * 100);
}

/** Net mind changes: how many more people switched to one side than to the other. */
export function netMindShift(changesToA: number, changesToB: number): { net: number; toward: 'A' | 'B' | null } {
  const diff = changesToA - changesToB;
  return { net: Math.abs(diff), toward: diff > 0 ? 'A' : diff < 0 ? 'B' : null };
}

/** "just now", "4 minutes ago", "3 days ago": the long form, for prose. */
export function timeAgoLong(iso: string, now: number = Date.now()): string {
  const m = Math.round(Math.max(0, now - new Date(iso).getTime()) / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString();
}

/** "3h left", "2d left": how long until a moment still ahead. Null once it has passed, or when it never ends. */
export function timeLeft(iso: string | null, now: number = Date.now()): string | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return null;
  const h = Math.ceil(ms / 3_600_000);
  return h < 48 ? `${h}h left` : `${Math.ceil(h / 24)}d left`;
}

/** "20m", "1h", "23h": a wait still ahead. Counted in minutes under an hour, so a short one is not rounded up to a whole one. */
export function waitLabel(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  return minutes < 60 ? `${minutes}m` : `${Math.ceil(minutes / 60)}h`;
}
