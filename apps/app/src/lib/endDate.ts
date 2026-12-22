import { END_OPTION_MS, type EndOption } from '@consensus/shared';

export function endsAtFor(option: EndOption, now: Date): Date | null {
  const ms = END_OPTION_MS[option];
  return ms === null ? null : new Date(now.getTime() + ms);
}
