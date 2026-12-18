import { END_OPTION_MS, type EndOption } from '@consensus/shared';

export const MAX_END_DAYS = 30;
const PRESETS = ['1d', '3d', '7d', '30d'] as const satisfies readonly EndOption[];

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

export function dayDiff(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86_400_000);
}

export function sameDay(a: Date, b: Date): boolean {
  return dayDiff(a, b) === 0;
}

/** The API only takes presets: pick the shortest one that runs through the picked day. */
export function endOptionFor(picked: Date, now: Date): EndOption {
  const days = dayDiff(now, picked);
  return PRESETS.find((p) => (END_OPTION_MS[p] ?? 0) >= days * 86_400_000) ?? '30d';
}

export function endsAtFor(option: EndOption, now: Date): Date | null {
  const ms = END_OPTION_MS[option];
  return ms === null ? null : new Date(now.getTime() + ms);
}

/** Days of a month laid out in Sunday-first weeks; null pads the leading/trailing cells. */
export function monthGrid(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const count = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: first.getDay() }, () => null);
  for (let day = 1; day <= count; day++) cells.push(new Date(year, month, day));
  while (cells.length % 7) cells.push(null);
  return cells;
}
