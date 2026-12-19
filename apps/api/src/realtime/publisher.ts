import { debateChannel, type DebateCounts, type ServerEvent } from '@consensus/shared';
import type { Publish } from '../services/events';
import { createThrottle } from './throttle';

/** ws.ts contract: counts.updated at most 1/s per debate. */
export const COUNTS_THROTTLE_MS = 1000;

/** Publisher connection: no offline queue, so commands fail at once while Redis is down. */
export const PUBLISHER_REDIS_OPTIONS = { enableOfflineQueue: false, maxRetriesPerRequest: 1 } as const;

type RedisPublish = { publish(channel: string, message: string): Promise<unknown> };
type Log = { warn(obj: object, msg: string): void };
/** Current counts straight from the DB (null if the debate is gone). */
export type ReadCounts = (debateId: string) => Promise<DebateCounts | null>;

/**
 * Publisher for services/events.ts: sends events to Redis `debate:<id>`.
 * Fire-and-forget: it never awaits Redis, so a slow or down Redis can't delay a vote response.
 * counts.updated is throttled (first now, latest at the end of each 1 s window); others pass through.
 *
 * Writers publish after commit in no fixed order, so the last value pushed in a window can be
 * older than the DB (votes commit 5 then 6, publish 6 then 5). With `readCounts`, the trailing
 * edge re-reads the DB instead, so the final event of a burst always carries the settled counts.
 */
export function createRedisPublisher(redis: RedisPublish, log: Log, readCounts?: ReadCounts) {
  const send = (debateId: string, event: ServerEvent) => {
    redis
      .publish(debateChannel(debateId), JSON.stringify(event))
      .catch((err: unknown) => log.warn({ err, debateId, type: event.type }, 'realtime publish failed'));
  };
  const counts = createThrottle<ServerEvent>(COUNTS_THROTTLE_MS, (debateId, event, edge) => {
    if (edge === 'leading' || !readCounts || event.type !== 'counts.updated') return send(debateId, event);
    readCounts(debateId).then(
      (fresh) => send(debateId, fresh ? { ...event, counts: fresh } : event),
      (err: unknown) => {
        log.warn({ err, debateId }, 'realtime: could not re-read counts; sending the last pushed value');
        send(debateId, event);
      },
    );
  });

  const publish: Publish = (debateId, event) => {
    if (event.type === 'counts.updated') counts.push(debateId, event);
    else send(debateId, event);
  };
  return { publish, close: () => counts.close() };
}
