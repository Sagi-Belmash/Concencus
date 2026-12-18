/** Anything we can push a text frame to (a WebSocket in prod, a fake in tests). */
export type Sink = { send(data: string): void };

/**
 * Local (this process) registry of which socket watches which debate.
 * Redis fans events out to every API process; each process delivers to its own sockets.
 */
export function createHub(maxSubscriptionsPerSocket: number) {
  const bySink = new Map<Sink, Set<string>>();
  const byDebate = new Map<string, Set<Sink>>();

  return {
    /** False when the socket already watches the max number of debates. */
    subscribe(sink: Sink, debateId: string): boolean {
      const mine = bySink.get(sink) ?? new Set<string>();
      if (!mine.has(debateId) && mine.size >= maxSubscriptionsPerSocket) return false;
      mine.add(debateId);
      bySink.set(sink, mine);
      const watchers = byDebate.get(debateId) ?? new Set<Sink>();
      watchers.add(sink);
      byDebate.set(debateId, watchers);
      return true;
    },
    unsubscribe(sink: Sink, debateId: string) {
      bySink.get(sink)?.delete(debateId);
      const watchers = byDebate.get(debateId);
      if (!watchers) return;
      watchers.delete(sink);
      if (watchers.size === 0) byDebate.delete(debateId);
    },
    /** Socket closed: forget all its subscriptions. */
    remove(sink: Sink) {
      for (const debateId of bySink.get(sink) ?? []) this.unsubscribe(sink, debateId);
      bySink.delete(sink);
    },
    /** Push one already-serialized event to every local watcher of the debate. */
    deliver(debateId: string, payload: string) {
      for (const sink of byDebate.get(debateId) ?? []) {
        try {
          sink.send(payload);
        } catch {
          // A socket mid-close can throw; the close handler removes it.
        }
      }
    },
    watcherCount(debateId: string) {
      return byDebate.get(debateId)?.size ?? 0;
    },
  };
}

export type Hub = ReturnType<typeof createHub>;
