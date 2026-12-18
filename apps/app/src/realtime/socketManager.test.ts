import type { ServerEvent } from '@consensus/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BACKOFF_MAX_MS,
  createSocketManager,
  IDLE_CLOSE_MS,
  PING_MS,
  STALE_MS,
  WAKE_SILENCE_MS,
  type SocketLike,
} from './socketManager';

const D1 = '00000000-0000-4000-8000-000000000001';
const D2 = '00000000-0000-4000-8000-000000000002';

class FakeSocket implements SocketLike {
  readyState = 0;
  sent: Array<Record<string, unknown>> = [];
  closed = false;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  send(data: string) {
    this.sent.push(JSON.parse(data) as Record<string, unknown>);
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    this.readyState = 3;
    this.onclose?.();
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  push(e: ServerEvent) {
    this.onmessage?.({ data: JSON.stringify(e) });
  }
}

function setup() {
  const sockets: FakeSocket[] = [];
  const events: ServerEvent[] = [];
  const reconnects: string[][] = [];
  const m = createSocketManager({
    url: 'ws://x/v1/ws',
    createSocket: () => {
      const s = new FakeSocket();
      sockets.push(s);
      return s;
    },
    onEvent: (e) => events.push(e),
    onResync: (ids) => reconnects.push(ids),
  });
  return { m, sockets, events, reconnects, last: () => sockets.at(-1)! };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('socket manager', () => {
  it('connects on first subscribe, subscribes on open, reports connected', () => {
    const { m, sockets, last } = setup();
    expect(sockets).toHaveLength(0);
    m.subscribe(D1);
    expect(m.isConnected()).toBe(false);
    last().open();
    expect(last().sent).toEqual([{ type: 'subscribe', debateId: D1 }]);
    expect(m.isConnected()).toBe(true);
  });

  it('refcounts: one subscribe per debate, unsubscribe only when the last screen leaves', () => {
    const { m, last } = setup();
    const off1 = m.subscribe(D1);
    last().open();
    const off2 = m.subscribe(D1);
    off1();
    expect(last().sent).toEqual([{ type: 'subscribe', debateId: D1 }]);
    off2();
    expect(last().sent.at(-1)).toEqual({ type: 'unsubscribe', debateId: D1 });
  });

  it('passes valid events through and drops junk', () => {
    const { m, events, last } = setup();
    m.subscribe(D1);
    last().open();
    last().onmessage?.({ data: 'nope' });
    last().onmessage?.({ data: JSON.stringify({ type: 'weird' }) });
    last().push({ type: 'pong' });
    expect(events).toEqual([{ type: 'pong' }]);
  });

  it('reconnects with backoff, resubscribes everything, and asks for a refetch', () => {
    const { m, sockets, reconnects, last } = setup();
    m.subscribe(D1);
    m.subscribe(D2);
    last().open();
    const statuses: boolean[] = [];
    m.onStatus(() => statuses.push(m.isConnected()));

    last().close();
    expect(statuses).toEqual([false]);
    vi.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(2);
    last().close(); // fails again: next wait is longer
    vi.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(2);
    vi.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(3);

    last().open();
    expect(last().sent).toEqual([
      { type: 'subscribe', debateId: D1 },
      { type: 'subscribe', debateId: D2 },
    ]);
    expect(reconnects).toEqual([[D1, D2]]);
    expect(statuses).toEqual([false, true]);
  });

  it('backoff is capped', () => {
    const { m, sockets, last } = setup();
    m.subscribe(D1);
    for (let i = 0; i < 12; i++) {
      last().close();
      vi.advanceTimersByTime(BACKOFF_MAX_MS);
    }
    expect(sockets.length).toBe(13);
  });

  it('pings, and drops a socket that went silent (half-open)', () => {
    const { m, sockets, last } = setup();
    m.subscribe(D1);
    last().open();
    vi.advanceTimersByTime(PING_MS);
    expect(last().sent.at(-1)).toEqual({ type: 'ping' });
    vi.advanceTimersByTime(STALE_MS);
    expect(sockets[0]!.closed).toBe(true);
    expect(m.isConnected()).toBe(false);
  });

  it('closes after the last screen leaves (with a grace period), no reconnect', () => {
    const { m, sockets, last } = setup();
    const off = m.subscribe(D1);
    last().open();
    off();
    vi.advanceTimersByTime(IDLE_CLOSE_MS);
    expect(last().closed).toBe(true);
    vi.advanceTimersByTime(BACKOFF_MAX_MS * 2);
    expect(sockets).toHaveLength(1);
  });

  it('pause() keeps the socket down until resume()', () => {
    const { m, sockets, reconnects, last } = setup();
    m.subscribe(D1);
    last().open();
    m.pause();
    expect(m.isConnected()).toBe(false);
    vi.advanceTimersByTime(BACKOFF_MAX_MS * 2);
    expect(sockets).toHaveLength(1);
    m.resume();
    last().open();
    expect(m.isConnected()).toBe(true);
    expect(reconnects).toEqual([[D1]]);
  });

  describe('wake() on app resume', () => {
    it('refetches watched debates and replaces a socket that went silent in the background', () => {
      const { m, sockets, reconnects, last } = setup();
      m.subscribe(D1);
      last().open();
      // Backgrounded: JS timers did not run, so no pings and nothing heard.
      vi.setSystemTime(Date.now() + WAKE_SILENCE_MS + 1);
      m.wake();
      expect(reconnects).toEqual([[D1]]);
      expect(sockets[0]!.closed).toBe(true);
      expect(sockets).toHaveLength(2);
      last().open();
      expect(last().sent).toEqual([{ type: 'subscribe', debateId: D1 }]);
      expect(m.isConnected()).toBe(true);
    });

    it('keeps a socket that was heard from recently and just pings it', () => {
      const { m, sockets, last } = setup();
      m.subscribe(D1);
      last().open();
      m.wake();
      expect(sockets).toHaveLength(1);
      expect(last().sent.at(-1)).toEqual({ type: 'ping' });
    });

    it('skips the backoff wait when the socket is down', () => {
      const { m, sockets, last } = setup();
      m.subscribe(D1);
      for (let i = 0; i < 5; i++) last().close(); // only the first counts; others are no-ops
      expect(sockets).toHaveLength(1);
      m.wake();
      expect(sockets).toHaveLength(2);
    });

    it('does nothing with no watched debates or while paused', () => {
      const { m, sockets, reconnects } = setup();
      m.wake();
      m.subscribe(D1);
      m.pause();
      m.wake();
      expect(sockets).toHaveLength(1);
      expect(reconnects).toEqual([]);
    });
  });
});
