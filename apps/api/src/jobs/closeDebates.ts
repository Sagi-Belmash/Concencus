import { closeEndedDebates, type Db } from '@consensus/db';
import type { Logger } from '../services/account';
import { getDebate } from '../services/debateDetail';
import { publish } from '../services/events';

/**
 * §2.10: flips open debates past `ends_at` to closed, then (after that write committed)
 * pushes `debate.closed` with the result card to each debate's channel.
 * One failed event never stops the others; the status change is already durable.
 */
export async function closeDebates(db: Db, log: Logger): Promise<{ closed: string[] }> {
  const rows = await closeEndedDebates(db);
  const closed = rows.map((r) => r.id);
  for (const id of closed) {
    try {
      const { result } = await getDebate(db, id, null);
      if (result) await publish(id, { type: 'debate.closed', debateId: id, result });
    } catch (err) {
      log.warn({ err, debateId: id }, 'close-debates: could not publish debate.closed');
    }
  }
  return { closed };
}
