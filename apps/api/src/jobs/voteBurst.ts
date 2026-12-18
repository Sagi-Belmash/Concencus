import type { Db } from '@consensus/db';
import { sql } from 'drizzle-orm';
import type { Redis } from 'ioredis';
import { z } from 'zod';
import { MINUTE_MS, type JobLogger } from './types';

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

export function burstOptionsFromEnv(env: NodeJS.ProcessEnv = process.env): BurstOptions {
  const o = optsSchema.parse(env);
  return {
    min: o.VOTE_BURST_MIN,
    ratio: o.VOTE_BURST_RATIO,
    windowMs: o.VOTE_BURST_WINDOW_MIN * MINUTE_MS,
    baselineMs: o.VOTE_BURST_BASELINE_HOURS * 60 * MINUTE_MS,
    ttlSec: Math.round(o.VOTE_BURST_TTL_HOURS * 3600),
  };
}

/** Flags debates whose new-stance count in the last window is >= min and >= ratio × baseline. */
export async function detectVoteBursts(
  db: Db,
  redis: Redis,
  log: JobLogger,
  opts: BurstOptions = burstOptionsFromEnv(),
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
    // Windows before the recent one, within the debate's lifetime (floor 1).
    const priorWindows = Math.max(1, (r.span_sec * 1000 - opts.windowMs) / opts.windowMs);
    const baseline = r.prior / priorWindows;
    if (r.recent < opts.ratio * baseline) continue;
    const burst = { debateId: r.id, recent: r.recent, baseline, windowMs: opts.windowMs, detectedAt };
    await redis.set(anomalyKey(r.id), JSON.stringify(burst), 'EX', opts.ttlSec);
    log.warn(burst, 'vote-burst: unusual vote burst on debate');
    bursts.push(burst);
  }
  return bursts;
}
