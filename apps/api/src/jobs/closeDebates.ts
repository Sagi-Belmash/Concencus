import { closeEndedDebates, type Db } from '@consensus/db';
import { isAppError } from '@consensus/shared';
import type { Redis } from 'ioredis';
import { withTimeout, type JobLogger } from './types';
import { getDebate } from '../services/debateDetail';
import { publish } from '../services/events';

/**
 * Debates whose `debate.closed` hasn't been sent yet. The status flip commits before the
 * publish, so without this a failed read or a restart mid-loop would lose the event for good
 * (the next run finds no open row). Each run retries every id still in the set.
 */
export const CLOSED_PENDING_KEY = 'jobs:debate-closed:pending';

/**
 * §2.10: flips debates past `ends_at` to closed, then (after that write committed)
 * pushes `debate.closed` with the result card to each debate's channel.
 * One failed event never stops the others; the status change is already durable.
 * Without Redis there is no retry: each debate gets one attempt.
 */
export async function closeDebates(db: Db, log: JobLogger, redis?: Redis): Promise<{ closed: string[] }> {
  const rows = await closeEndedDebates(db);
  const closed = rows.map((r) => r.id);
  const toSend = new Set(closed);

  if (redis) {
    try {
      if (closed.length > 0) await withTimeout(redis.sadd(CLOSED_PENDING_KEY, ...closed));
      for (const id of await withTimeout(redis.smembers(CLOSED_PENDING_KEY))) toSend.add(id);
    } catch (err) {
      log.warn({ err }, 'close-debates: pending set unavailable; no retry this run');
    }
  }

  for (const id of toSend) {
    let done: boolean;
    try {
      const { result } = await getDebate(db, id, null);
      if (result) await publish(id, { type: 'debate.closed', debateId: id, result });
      // No result = not closed any more (e.g. removed): nothing to announce.
      done = true;
    } catch (err) {
      // NOT_FOUND (removed) will never succeed: drop it too.
      done = isAppError(err) && err.code === 'NOT_FOUND';
      log.warn({ err, debateId: id }, 'close-debates: could not publish debate.closed');
    }
    if (done && redis) {
      await withTimeout(redis.srem(CLOSED_PENDING_KEY, id)).catch((err: unknown) =>
        log.warn({ err, debateId: id }, 'close-debates: could not clear pending id'),
      );
    }
  }
  return { closed };
}
