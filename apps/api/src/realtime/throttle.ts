/**
 * Per-key throttle: the first value goes out at once (leading edge), values pushed inside the
 * window are held and only the latest is sent when the window ends (trailing edge).
 * So a burst costs at most 1 send per window per key, and the last value is never lost.
 * `send` is told which edge fired, so a caller can refresh a trailing value that may be stale.
 */
export type Edge = 'leading' | 'trailing';

export function createThrottle<T>(windowMs: number, send: (key: string, value: T, edge: Edge) => void) {
  type Slot = { timer: ReturnType<typeof setTimeout>; pending: { value: T } | null };
  const slots = new Map<string, Slot>();

  const openWindow = (key: string): Slot => {
    const slot: Slot = {
      pending: null,
      timer: setTimeout(() => {
        slots.delete(key);
        // Something arrived during the window: send it and start a new window behind it.
        if (slot.pending) {
          send(key, slot.pending.value, 'trailing');
          slots.set(key, openWindow(key));
        }
      }, windowMs),
    };
    return slot;
  };

  return {
    push(key: string, value: T) {
      const slot = slots.get(key);
      if (slot) {
        slot.pending = { value };
        return;
      }
      send(key, value, 'leading');
      slots.set(key, openWindow(key));
    },
    close() {
      for (const slot of slots.values()) clearTimeout(slot.timer);
      slots.clear();
    },
  };
}
