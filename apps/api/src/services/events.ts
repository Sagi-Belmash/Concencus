import type { ServerEvent } from '@consensus/shared';

/** Pushes one event to the debate's channel (`debate:<id>`). */
export type Publish = (debateId: string, event: ServerEvent) => void | Promise<void>;

/**
 * No-op until C3 wires Redis pub/sub with `setPublisher` at boot (owner: C3).
 * C3: throttle `counts.updated` to 1/s per debate in your publisher (contract in ws.ts).
 */
let publisher: Publish = () => {};

export function setPublisher(next: Publish) {
  publisher = next;
}

/** Call only AFTER commit. Never throws: a realtime hiccup must not fail a vote. */
export async function publish(debateId: string, event: ServerEvent) {
  try {
    await publisher(debateId, event);
  } catch (err) {
    console.error('publish failed', { debateId, type: event.type, err });
  }
}
