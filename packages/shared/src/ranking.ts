import { BADGE_THRESHOLDS, type Badge, type Side } from './constants';

const HOUR_MS = 3_600_000;

const hoursSince = (from: Date | string, now: Date): number =>
  Math.max(0, (now.getTime() - new Date(from).getTime()) / HOUR_MS);

/** §2.14: (helpful + 5 * persuaded) / (hours_since_posted + 2)^1.5 */
export function argumentScore(
  a: { helpfulCount: number; persuadedCount: number; createdAt: Date | string },
  now: Date = new Date(),
): number {
  return (a.helpfulCount + 5 * a.persuadedCount) / Math.pow(hoursSince(a.createdAt, now) + 2, 1.5);
}

/** §2.15: (votes + 3 * mind changes + arguments) / (hours_since_created + 2)^1.5 */
export function hotScore(
  d: {
    votesA: number;
    votesB: number;
    changesToA: number;
    changesToB: number;
    argumentCount: number;
    createdAt: Date | string;
  },
  now: Date = new Date(),
): number {
  const activity =
    d.votesA + d.votesB + 3 * (d.changesToA + d.changesToB) + d.argumentCount;
  return activity / Math.pow(hoursSince(d.createdAt, now) + 2, 1.5);
}

/**
 * Same formula as hotScore, as a SQL expression for the 5-minute job / ORDER BY.
 * Column names match the `debates` table.
 */
export const HOT_SCORE_SQL =
  '(votes_a + votes_b + 3 * (changes_to_a + changes_to_b) + argument_count)::float8 / power(extract(epoch from (now() - created_at)) / 3600.0 + 2, 1.5)';

/** Same formula as argumentScore, as a SQL expression on the `arguments` table. */
export const ARGUMENT_SCORE_SQL =
  '(helpful_count + 5 * persuaded_count)::float8 / power(extract(epoch from (now() - created_at)) / 3600.0 + 2, 1.5)';

/** §2.16: badges are computed, never stored. */
export function computeBadges(u: {
  mindsChanged: number;
  persuadedCount: number;
  maxDebateVotes: number; // highest votes_a + votes_b over debates they authored
}): Badge[] {
  const badges: Badge[] = [];
  if (u.mindsChanged >= BADGE_THRESHOLDS.openMind) badges.push('open_mind');
  if (u.persuadedCount >= BADGE_THRESHOLDS.persuader) badges.push('persuader');
  if (u.maxDebateVotes >= BADGE_THRESHOLDS.debateStarter) badges.push('debate_starter');
  return badges;
}

export function winnerOf(votesA: number, votesB: number): Side | 'tie' {
  if (votesA === votesB) return 'tie';
  return votesA > votesB ? 'A' : 'B';
}
