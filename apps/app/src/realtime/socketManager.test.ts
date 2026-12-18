import type { ServerEvent } from '@consensus/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BACKOFF_MAX_MS,
  createSocketManager,
  IDLE_CLOSE_MS,
  MAX_SUBSCRIPTIONS,
  PING_MS,
  STALE_MS,
  WAKE_SILENCE_MS,
  type SocketLike,
} from './socketManager';

const D1 = '00000000-0000-4000-8000-000000000001';
const D2 = '00000000-0000-4000-8000-000000000002';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const SUB = (debateId: string) => ({ type: 'subscribe', debateId });
const PING = { type: 'ping' };

class FakeSocket implements SocketLike {
  readyState = 0;
  sent: Array<Record<string, unknown>> = [];
  closed = false;
  /** Half-open: close() starts the handshake but onclose never fires (no answer from the peer). */
  halfOpen = false;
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
    this.readyState = this.halfOpen ? 2 : 3;
    if (!this.halfOpen) this.onclose?.();
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  push(e: ServerEvent) {
    this.onmessage?.({ data: JSON.stringify(e) });
  }
  /** The server answers the ping sent after the subscribes. */
  pong() {
    this.push({ type: 'pong' });
  }
}

function setup() {
  const sockets: FakeSocket[] = [];
  const events: ServerEvent[] = [];
  const resyncs: string[][] = [];
  const m = createSocketManager({
    url: 'ws://x/v1/ws',
    createSocket: () => {
      const s = new FakeSocket();
      sockets.push(s);
      return s;
    },
    onEvent: (e) => events.push(e),
    onResync: (ids) => resyncs.push(ids),
  });
  return { m, sockets, events, resyncs, last: () => sockets.at(-1)! };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('socket manager', () => {
  it('connects on first subscribe; a debate is live only after the server confirms it', () => {
    const { m, sockets, resyncs, last } = setup();
    expect(sockets).toHaveLength(0);
    m.subscribe(D1);
    expect(m.isLive(D1)).toBe(false);
    last().open();
    expect(last().sent).toEqual([SUB(D1), PING]);
    expect(m.isConnected()).toBe(true);
    // Socket open but subscription not confirmed yet: keep polling.
    expect(m.isLive(D1)).toBe(false);
    last().pong();
    expect(m.isLive(D1)).toBe(true);
    // Refetch after confirmation: closes the gap between the page's first GET and the subscribe.
    expect(resyncs).toEqual([[D1]]);
  });

  it('a new subscribe on an open socket is confirmed and refetched too', () => {
    const { m, resyncs, last } = setup();
    m.subscribe(D1);
    last().open();
    last().pong();
    m.subscribe(D2);
    expect(last().sent.slice(-2)).toEqual([SUB(D2), PING]);
    expect(m.isLive(D2)).toBe(false);
    last().pong();
    expect(m.isLive(D2)).toBe(true);
    expect(resyncs).toEqual([[D1], [D2]]);
  });

  it('an older pong does not confirm a later subscribe', () => {
    const { m, last } = setup();
    m.subscribe(D1);
    last().open();
    m.subscribe(D2); // two pings out: one for D1, one for D2
    last().pong();
    expect(m.isLive(D1)).toBe(true);
    expect(m.isLive(D2)).toBe(false);
    last().pong();
    expect(m.isLive(D2)).toBe(true);
  });

  it('refcounts: one subscribe per debate, unsubscribe only when the last screen leaves', () => {
    const { m, last } = setup();
    const off1 = m.subscribe(D1);
    last().open();
    last().pong();
    const off2 = m.subscribe(D1);
    off1();
    expect(last().sent).toEqual([SUB(D1), PING]);
    off2();
    expect(last().sent.at(-1)).toEqual({ type: 'unsubscribe', debateId: D1 });
    expect(m.isLive(D1)).toBe(false);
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

  it('reconnects with backoff, resubscribes everything, and refetches once confirmed', () => {
    const { m, sockets, resyncs, last } = setup();
    m.subscribe(D1);
    m.subscribe(D2);
    last().open();
    last().pong();
    resyncs.length = 0;
    const statuses: boolean[] = [];
    m.onStatus(() => statuses.push(m.isLive(D1)));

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
    expect(last().sent).toEqual([SUB(D1), SUB(D2), PING]);
    last().pong();
    expect(resyncs).toEqual([[D1, D2]]);
    expect(statuses.at(-1)).toBe(true);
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

  it('pings, and drops a silent half-open socket at once, then reconnects', () => {
    const { m, sockets, last } = setup();
    m.subscribe(D1);
    last().open();
    last().pong();
    last().halfOpen = true; // network gone: close() will never produce onclose
    vi.advanceTimersByTime(PING_MS);
    expect(last().sent.at(-1)).toEqual(PING);
    vi.advanceTimersByTime(STALE_MS);
    expect(sockets[0]!.closed).toBe(true);
    // Not waiting for an onclose that never comes: polling resumes and a retry is scheduled.
    expect(m.isConnected()).toBe(false);
    expect(m.isLive(D1)).toBe(false);
    vi.advanceTimersByTime(BACKOFF_MAX_MS);
    expect(sockets.length).toBeGreaterThan(1);
  });

  it('an error drops the socket and retries even if onclose never follows', () => {
    const { m, sockets, last } = setup();
    m.subscribe(D1);
    last().open();
    last().halfOpen = true;
    last().onerror?.();
    expect(m.isConnected()).toBe(false);
    vi.advanceTimersByTime(BACKOFF_MAX_MS);
    expect(sockets).toHaveLength(2);
  });

  it(`stays on polling past ${MAX_SUBSCRIPTIONS} debates, and goes live when a slot frees up`, () => {
    const { m, last } = setup();
    const offs = Array.from({ length: MAX_SUBSCRIPTIONS + 1 }, (_, i) => m.subscribe(id(i + 1)));
    last().open();
    last().pong();
    const extra = id(MAX_SUBSCRIPTIONS + 1);
    expect(last().sent.filter((x) => x.type === 'subscribe')).toHaveLength(MAX_SUBSCRIPTIONS);
    expect(m.isLive(id(1))).toBe(true);
    expect(m.isLive(extra)).toBe(false);
    offs[0]!();
    expect(last().sent.slice(-2)).toEqual([SUB(extra), PING]);
    last().pong();
    expect(m.isLive(extra)).toBe(true);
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
    const { m, sockets, resyncs, last } = setup();
    m.subscribe(D1);
    last().open();
    last().pong();
    m.pause();
    expect(m.isLive(D1)).toBe(false);
    vi.advanceTimersByTime(BACKOFF_MAX_MS * 2);
    expect(sockets).toHaveLength(1);
    m.resume();
    last().open();
    last().pong();
    expect(m.isLive(D1)).toBe(true);
    expect(resyncs).toEqual([[D1], [D1]]);
  });

  describe('wake() on app resume', () => {
    it('refetches watched debates and replaces a socket that went silent in the background', () => {
      const { m, sockets, resyncs, last } = setup();
      m.subscribe(D1);
      last().open();
      last().pong();
      resyncs.length = 0;
      // Backgrounded: JS timers did not run, so no pings and nothing heard.
      vi.setSystemTime(Date.now() + WAKE_SILENCE_MS + 1);
      m.wake();
      expect(resyncs).toEqual([[D1]]);
      expect(sockets[0]!.closed).toBe(true);
      expect(sockets).toHaveLength(2);
      last().open();
      expect(last().sent).toEqual([SUB(D1), PING]);
      last().pong();
      expect(m.isLive(D1)).toBe(true);
    });

    it('keeps a socket that was heard from recently and just pings it', () => {
      const { m, sockets, last } = setup();
      m.subscribe(D1);
      last().open();
      m.wake();
      expect(sockets).toHaveLength(1);
      expect(last().sent.at(-1)).toEqual(PING);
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
      const { m, sockets, resyncs } = setup();
      m.wake();
      m.subscribe(D1);
      m.pause();
      m.wake();
      expect(sockets).toHaveLength(1);
      expect(resyncs).toEqual([]);
    });
  });
});
