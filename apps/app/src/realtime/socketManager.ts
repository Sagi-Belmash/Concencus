import { serverEventSchema, type ServerEvent } from '@consensus/shared';

/** The slice of the browser/RN WebSocket we use (lets tests pass a fake). */
export type SocketLike = {
  readyState: number;
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  onmessage: ((e: { data: unknown }) => void) | null;
};

export type ManagerOptions = {
  url: string;
  createSocket: (url: string) => SocketLike;
  onEvent: (event: ServerEvent) => void;
  /**
   * These debates may have missed events: refetch them. Called once the server has confirmed
   * their subscription (first open, reconnect, new subscribe), and on app resume.
   */
  onResync: (debateIds: string[]) => void;
};

const OPEN = 1;
export const BACKOFF_BASE_MS = 1000;
export const BACKOFF_MAX_MS = 30_000;
/** Client ping cadence; a socket silent for STALE_MS is treated as dead (half-open on mobile). */
export const PING_MS = 25_000;
export const STALE_MS = 60_000;
/** Keep the socket a little after the last screen leaves (back/forward navigation). */
export const IDLE_CLOSE_MS = 10_000;
/** On app resume, a socket that heard nothing for this long is presumed dead and replaced. */
export const WAKE_SILENCE_MS = 30_000;
/** Same as the server's MAX_SUBSCRIPTIONS_PER_SOCKET: debates past it stay on polling. */
export const MAX_SUBSCRIPTIONS = 20;

/**
 * One app-wide socket. Screens subscribe per debate (refcounted); the manager connects on demand,
 * resubscribes after reconnects (exponential backoff + jitter), and reports per debate whether it
 * is live.
 *
 * A debate is live only once the server has confirmed its subscription: we send a ping right
 * after the subscribe, and the server answers messages in order, so that ping's pong means the
 * subscription is registered. We then refetch the debate, which closes the gap between the
 * page's first GET and the subscription. Until then (and past the cap) the debate keeps polling.
 */
export function createSocketManager(opts: ManagerOptions) {
  const refs = new Map<string, number>();
  const listeners = new Set<() => void>();
  /** Subscriptions on the current socket: confirmed, and waiting for the pong with this number. */
  const live = new Set<string>();
  const waiting = new Map<string, number>();
  let socket: SocketLike | null = null;
  let connected = false;
  let pingsSent = 0;
  let pongsSeen = 0;
  let attempt = 0;
  let paused = false;
  let lastSeen = 0;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;

  const notify = () => {
    for (const l of listeners) l();
  };
  const isOpen = () => socket?.readyState === OPEN;
  const sendRaw = (msg: object) => {
    if (isOpen()) socket?.send(JSON.stringify(msg));
  };
  const ping = () => {
    if (!isOpen()) return;
    sendRaw({ type: 'ping' });
    pingsSent += 1;
  };
  const clear = (t: ReturnType<typeof setTimeout> | null) => t && clearTimeout(t);

  /** Subscribe every watched debate not yet on this socket, up to the cap, then one ping as ack. */
  function subscribePending() {
    if (!isOpen()) return;
    let sent = false;
    for (const debateId of refs.keys()) {
      if (live.has(debateId) || waiting.has(debateId)) continue;
      if (live.size + waiting.size >= MAX_SUBSCRIPTIONS) break;
      sendRaw({ type: 'subscribe', debateId });
      waiting.set(debateId, pingsSent + 1);
      sent = true;
    }
    if (sent) ping();
  }

  function onPong() {
    pongsSeen += 1;
    const confirmed: string[] = [];
    for (const [debateId, seq] of waiting) {
      if (seq > pongsSeen) continue;
      waiting.delete(debateId);
      live.add(debateId);
      confirmed.push(debateId);
    }
    if (confirmed.length === 0) return;
    notify();
    opts.onResync(confirmed);
  }

  function open() {
    clear(retryTimer);
    retryTimer = null;
    if (socket || paused || refs.size === 0) return;
    const s = opts.createSocket(opts.url);
    socket = s;
    s.onopen = () => {
      attempt = 0;
      lastSeen = Date.now();
      connected = true;
      notify();
      subscribePending();
      pingTimer = setInterval(() => {
        // A half-open socket may not fire onclose for minutes: drop it ourselves and retry.
        if (Date.now() - lastSeen > STALE_MS) dropAndRetry(s);
        else ping();
      }, PING_MS);
    };
    s.onmessage = (e) => {
      lastSeen = Date.now();
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(e.data));
      } catch {
        return;
      }
      const res = serverEventSchema.safeParse(parsed);
      if (!res.success) return;
      if (res.data.type === 'pong') onPong();
      opts.onEvent(res.data);
    };
    s.onerror = () => dropAndRetry(s);
    s.onclose = () => dropAndRetry(s);
  }

  /** Forget `s` now (don't wait for its onclose, which a half-open socket may never fire) and retry. */
  function dropAndRetry(s: SocketLike) {
    if (socket !== s) return;
    detach();
    s.close();
    scheduleRetry();
  }

  function scheduleRetry() {
    if (paused || refs.size === 0 || retryTimer) return;
    const backoff = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** attempt);
    attempt += 1;
    retryTimer = setTimeout(open, backoff / 2 + Math.random() * (backoff / 2));
  }

  /** Forget the current socket (its late onclose is then ignored) and report disconnected. */
  function detach(): SocketLike | null {
    const s = socket;
    socket = null;
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = null;
    const changed = connected || live.size > 0;
    connected = false;
    live.clear();
    waiting.clear();
    pingsSent = 0;
    pongsSeen = 0;
    if (changed) notify();
    return s;
  }

  function shutdown() {
    clear(retryTimer);
    retryTimer = null;
    detach()?.close();
  }

  return {
    /** Returns the matching unsubscribe. */
    subscribe(debateId: string): () => void {
      clear(idleTimer);
      idleTimer = null;
      refs.set(debateId, (refs.get(debateId) ?? 0) + 1);
      subscribePending();
      open();
      return () => {
        const left = (refs.get(debateId) ?? 1) - 1;
        if (left > 0) return void refs.set(debateId, left);
        refs.delete(debateId);
        const wasLive = live.delete(debateId);
        if (waiting.delete(debateId) || wasLive) sendRaw({ type: 'unsubscribe', debateId });
        if (wasLive) notify();
        // A slot freed up: a debate that was over the cap can go live now.
        subscribePending();
        if (refs.size === 0) idleTimer = setTimeout(shutdown, IDLE_CLOSE_MS);
      };
    },
    /** The socket is open (some debates may still be waiting for their confirmation). */
    isConnected: () => connected,
    /** Events for this debate are flowing: the caller can stop polling it. */
    isLive: (debateId: string) => live.has(debateId),
    onStatus(listener: () => void): () => void {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /**
     * App came back to the foreground (native AppState 'active'). Refetch what we watch, replace a
     * socket that went silent while backgrounded (it may be half-open), and skip any backoff wait.
     */
    wake() {
      if (paused || refs.size === 0) return;
      opts.onResync([...refs.keys()]);
      if (isOpen() && Date.now() - lastSeen > WAKE_SILENCE_MS) detach()?.close();
      if (socket) return void ping();
      attempt = 0;
      open();
    },
    /** Dev/QA: drop the socket and stay down, so the polling fallback can be seen. */
    pause() {
      paused = true;
      shutdown();
    },
    resume() {
      paused = false;
      open();
    },
  };
}

export type SocketManager = ReturnType<typeof createSocketManager>;
