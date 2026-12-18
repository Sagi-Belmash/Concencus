import { debateChannel, type ServerEvent } from '@consensus/shared';
import type { Publish } from '../services/events';
import { createThrottle } from './throttle';

/** ws.ts contract: counts.updated at most 1/s per debate. */
export const COUNTS_THROTTLE_MS = 1000;

/** Publisher connection: no offline queue, so commands fail at once while Redis is down. */
export const PUBLISHER_REDIS_OPTIONS = { enableOfflineQueue: false, maxRetriesPerRequest: 1 } as const;

type RedisPublish = { publish(channel: string, message: string): Promise<unknown> };
type Log = { warn(obj: object, msg: string): void };

/**
 * Publisher for services/events.ts: sends events to Redis `debate:<id>`.
 * Fire-and-forget: it never awaits Redis, so a slow or down Redis can't delay a vote response.
 * counts.updated is throttled (first now, latest at the end of each 1 s window); others pass through.
 */
export function createRedisPublisher(redis: RedisPublish, log: Log) {
  const send = (debateId: string, event: ServerEvent) => {
    redis
      .publish(debateChannel(debateId), JSON.stringify(event))
      .catch((err: unknown) => log.warn({ err, debateId, type: event.type }, 'realtime publish failed'));
  };
  const counts = createThrottle<ServerEvent>(COUNTS_THROTTLE_MS, send);

  const publish: Publish = (debateId, event) => {
    if (event.type === 'counts.updated') counts.push(debateId, event);
    else send(debateId, event);
  };
  return { publish, close: () => counts.close() };
}
