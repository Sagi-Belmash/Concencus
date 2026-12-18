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
  /** After a reconnect or an app resume: these debates may have missed events, refetch them. */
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

/**
 * One app-wide socket. Screens subscribe per debate (refcounted); the manager connects on demand,
 * resubscribes after reconnects (exponential backoff + jitter), and reports `connected`.
 */
export function createSocketManager(opts: ManagerOptions) {
  const refs = new Map<string, number>();
  const listeners = new Set<() => void>();
  let socket: SocketLike | null = null;
  let connected = false;
  let attempt = 0;
  let everOpened = false;
  let paused = false;
  let lastSeen = 0;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;

  const setConnected = (v: boolean) => {
    if (connected === v) return;
    connected = v;
    for (const l of listeners) l();
  };
  const sendRaw = (msg: object) => {
    if (socket?.readyState === OPEN) socket.send(JSON.stringify(msg));
  };
  const clear = (t: ReturnType<typeof setTimeout> | null) => t && clearTimeout(t);

  function open() {
    clear(retryTimer);
    retryTimer = null;
    if (socket || paused || refs.size === 0) return;
    const s = opts.createSocket(opts.url);
    socket = s;
    s.onopen = () => {
      attempt = 0;
      lastSeen = Date.now();
      for (const debateId of refs.keys()) sendRaw({ type: 'subscribe', debateId });
      setConnected(true);
      if (everOpened) opts.onResync([...refs.keys()]);
      everOpened = true;
      pingTimer = setInterval(() => {
        if (Date.now() - lastSeen > STALE_MS) s.close();
        else sendRaw({ type: 'ping' });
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
      if (res.success) opts.onEvent(res.data);
    };
    s.onerror = () => s.close();
    s.onclose = () => {
      if (socket !== s) return;
      detach();
      scheduleRetry();
    };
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
    setConnected(false);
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
      const n = refs.get(debateId) ?? 0;
      refs.set(debateId, n + 1);
      if (n === 0) sendRaw({ type: 'subscribe', debateId });
      open();
      return () => {
        const left = (refs.get(debateId) ?? 1) - 1;
        if (left > 0) return void refs.set(debateId, left);
        refs.delete(debateId);
        sendRaw({ type: 'unsubscribe', debateId });
        if (refs.size === 0) idleTimer = setTimeout(shutdown, IDLE_CLOSE_MS);
      };
    },
    isConnected: () => connected,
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
      if (socket?.readyState === OPEN && Date.now() - lastSeen > WAKE_SILENCE_MS) detach()?.close();
      if (socket) return void sendRaw({ type: 'ping' });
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
