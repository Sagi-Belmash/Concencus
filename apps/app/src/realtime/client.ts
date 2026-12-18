import type { QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';
import { qk } from '../api/queryKeys';
import { API_URL, USE_MOCKS, WS_URL } from '../api/config';
import { applyEvent } from './applyEvent';
import { createSocketManager, type SocketLike, type SocketManager } from './socketManager';
import { resolveWsUrl } from './wsUrl';

let manager: SocketManager | null = null;

/** Adapts the platform WebSocket (web or React Native) to the manager's SocketLike. */
function wrapWebSocket(url: string): SocketLike {
  const ws = new WebSocket(url);
  const s: SocketLike = {
    get readyState() {
      return ws.readyState;
    },
    send: (data) => ws.send(data),
    close: () => ws.close(),
    onopen: null,
    onclose: null,
    onerror: null,
    onmessage: null,
  };
  ws.onopen = () => s.onopen?.();
  ws.onclose = () => s.onclose?.();
  ws.onerror = () => s.onerror?.();
  ws.onmessage = (e) => s.onmessage?.({ data: e.data });
  return s;
}

/** The app-wide socket manager, or null when realtime is off (mocks, or no URL configured). */
export function getSocketManager(qc: QueryClient): SocketManager | null {
  if (USE_MOCKS || typeof WebSocket === 'undefined') return null;
  const url = resolveWsUrl(WS_URL, API_URL);
  if (!url) return null;
  if (!manager) {
    manager = createSocketManager({
      url,
      createSocket: wrapWebSocket,
      onEvent: (e) => applyEvent(qc, e),
      // Missed argument.created / mind.changed too: argument columns never poll, so refetch them as well.
      onResync: (ids) => {
        for (const id of ids) {
          void qc.invalidateQueries({ queryKey: qk.debate(id) });
          void qc.invalidateQueries({ queryKey: qk.argumentsAll(id) });
        }
      },
    });
    // Native: timers and sockets stall in the background; resync when the app is active again.
    const m = manager;
    AppState.addEventListener('change', (state) => {
      if (state === 'active') m.wake();
    });
    // QA hook for the polling fallback: `__consensusRealtime.pause()` in the dev console.
    if (__DEV__) (globalThis as { __consensusRealtime?: SocketManager }).__consensusRealtime = manager;
  }
  return manager;
}
