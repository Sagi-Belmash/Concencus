import type { Db } from '@consensus/db';
import { sql } from 'drizzle-orm';
import type { Redis } from 'ioredis';
import { z } from 'zod';
import { MINUTE_MS, withTimeout, type JobLogger } from './types';

/**
 * Redis contract for C4's admin console:
 *   key   `anomaly:debate:<debateId>` (string, JSON `VoteBurst`), expires after `ttlSec`.
 *   List with `SCAN 0 MATCH anomaly:debate:* COUNT 100`, then GET each key.
 *   Re-detection overwrites the value and refreshes the TTL; nothing is ever written to Postgres.
 */
export const ANOMALY_KEY_PREFIX = 'anomaly:debate:';
export const anomalyKey = (debateId: string) => `${ANOMALY_KEY_PREFIX}${debateId}`;

export type VoteBurst = {
  debateId: string;
  /** New stances in the last `windowMs`. */
  recent: number;
  /**
   * Average new stances per window before the recent one, over min(debate age, baseline period),
   * so a young debate is compared with its own launch traffic, not a mostly-empty 24 h.
   */
  baseline: number;
  windowMs: number;
  detectedAt: string;
};

const optsSchema = z.object({
  /** Fewer new stances than this in one window is never a burst. */
  VOTE_BURST_MIN: z.coerce.number().int().positive().default(30),
  /** A burst is also at least this many times the baseline rate. */
  VOTE_BURST_RATIO: z.coerce.number().positive().default(5),
  VOTE_BURST_WINDOW_MIN: z.coerce.number().positive().default(5),
  VOTE_BURST_BASELINE_HOURS: z.coerce.number().positive().default(24),
  VOTE_BURST_TTL_HOURS: z.coerce.number().positive().default(24),
});

export type BurstOptions = { min: number; ratio: number; windowMs: number; baselineMs: number; ttlSec: number };

function toOptions(o: z.infer<typeof optsSchema>): BurstOptions {
  return {
    min: o.VOTE_BURST_MIN,
    ratio: o.VOTE_BURST_RATIO,
    windowMs: o.VOTE_BURST_WINDOW_MIN * MINUTE_MS,
    baselineMs: o.VOTE_BURST_BASELINE_HOURS * 60 * MINUTE_MS,
    ttlSec: Math.round(o.VOTE_BURST_TTL_HOURS * 3600),
  };
}

export const DEFAULT_BURST_OPTIONS: BurstOptions = toOptions(optsSchema.parse({}));

/**
 * Read once at boot (jobs plugin), not on every run. A bad `VOTE_BURST_*` value (e.g. a blank
 * `VOTE_BURST_MIN=` → 0) logs an error and falls back to the defaults, so detection keeps running.
 */
export function burstOptionsFromEnv(env: NodeJS.ProcessEnv = process.env, log?: JobLogger): BurstOptions {
  const parsed = optsSchema.safeParse(env);
  if (parsed.success) return toOptions(parsed.data);
  log?.error({ issues: parsed.error.issues }, 'vote-burst: invalid VOTE_BURST_* env; using defaults');
  return DEFAULT_BURST_OPTIONS;
}

/**
 * Flags debates whose new-stance count in the last window is >= min and >= ratio × baseline.
 * Debates younger than two windows are skipped: with no full prior window there is no
 * baseline, and every busy launch would look like a burst.
 */
export async function detectVoteBursts(
  db: Db,
  redis: Redis,
  log: JobLogger,
  opts: BurstOptions = DEFAULT_BURST_OPTIONS,
): Promise<VoteBurst[]> {
  const win = sql`make_interval(secs => ${opts.windowMs / 1000})`;
  const base = sql`make_interval(secs => ${opts.baselineMs / 1000})`;
  const rows = await db.execute<{ id: string; recent: number; prior: number; span_sec: number }>(sql`
    select s.debate_id as id,
      count(*) filter (where s.created_at > now() - ${win})::int as recent,
      count(*) filter (where s.created_at <= now() - ${win})::int as prior,
      extract(epoch from least(now() - d.created_at, ${base}))::float8 as span_sec
    from stances s
    join debates d on d.id = s.debate_id
    where s.created_at > now() - ${base}
    group by s.debate_id, d.created_at
    having count(*) filter (where s.created_at > now() - ${win}) >= ${opts.min}`);

  const detectedAt = new Date().toISOString();
  const bursts: VoteBurst[] = [];
  for (const r of rows) {
    const spanMs = r.span_sec * 1000;
    if (spanMs < 2 * opts.windowMs) continue;
    // Windows before the recent one, within the debate's lifetime (>= 1 after the age check).
    const priorWindows = (spanMs - opts.windowMs) / opts.windowMs;
    const baseline = r.prior / priorWindows;
    if (r.recent < opts.ratio * baseline) continue;
    const burst = { debateId: r.id, recent: r.recent, baseline, windowMs: opts.windowMs, detectedAt };
    // Log first, so a Redis failure never hides a burst; one failed write never stops the rest.
    log.warn(burst, 'vote-burst: unusual vote burst on debate');
    try {
      await withTimeout(redis.set(anomalyKey(r.id), JSON.stringify(burst), 'EX', opts.ttlSec));
    } catch (err) {
      log.error({ err, debateId: r.id }, 'vote-burst: could not store anomaly flag');
    }
    bursts.push(burst);
  }
  return bursts;
}
