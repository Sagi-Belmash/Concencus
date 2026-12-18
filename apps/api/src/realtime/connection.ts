import { clientMessageSchema, type ServerEvent } from '@consensus/shared';
import type { WebSocket } from '@fastify/websocket';
import type { Hub } from './hub';

/** Server pings every socket this often; one missed pong and the socket is dropped. */
export const HEARTBEAT_MS = 30_000;

export type LiveSocket = {
  /** Heartbeat tick: ping, or terminate if the last ping got no pong. */
  beat(): void;
  /** Close with 1013 "try again later" (realtime is unavailable; the client should back off). */
  drop(): void;
};

const TRY_AGAIN_LATER = 1013;

const send = (socket: WebSocket, event: ServerEvent) => socket.send(JSON.stringify(event));

function parse(raw: unknown) {
  try {
    return clientMessageSchema.safeParse(JSON.parse(String(raw)));
  } catch {
    return null;
  }
}

/** Wires one client socket to the hub: subscribe / unsubscribe / ping, heartbeat, cleanup. */
export function attachSocket(
  socket: WebSocket,
  hub: Hub,
  log: { warn(obj: object, msg: string): void },
  onGone: () => void,
): LiveSocket {
  let alive = true;
  socket.on('pong', () => {
    alive = true;
  });

  socket.on('message', (raw) => {
    const msg = parse(raw);
    // Bad input is ignored: the contract has no error event, and a broken client just gets nothing.
    if (!msg?.success) return;
    const m = msg.data;
    if (m.type === 'subscribe') {
      if (!hub.subscribe(socket, m.debateId)) log.warn({ debateId: m.debateId }, 'ws subscription cap reached');
    } else if (m.type === 'unsubscribe') hub.unsubscribe(socket, m.debateId);
    else send(socket, { type: 'pong' });
  });

  socket.on('close', () => {
    hub.remove(socket);
    onGone();
  });

  return {
    drop() {
      socket.close(TRY_AGAIN_LATER, 'realtime unavailable');
    },
    beat() {
      if (!alive) {
        socket.terminate();
        return;
      }
      alive = false;
      socket.ping();
    },
  };
}
