import websocket from '@fastify/websocket';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { Redis } from 'ioredis';
import { debateChannel } from '@consensus/shared';
import { setPublisher } from '../services/events';
import { attachSocket, HEARTBEAT_MS, type LiveSocket } from './connection';
import { createHub } from './hub';
import { createRedisPublisher, PUBLISHER_REDIS_OPTIONS } from './publisher';

/** A phone with many debate tabs open is fine; a script subscribing to everything is not. */
export const MAX_SUBSCRIPTIONS_PER_SOCKET = 20;
/** Client messages are tiny JSON objects. */
const MAX_PAYLOAD_BYTES = 1024;
/** `debate:` — derived so it can't drift from the shared channel name. */
const CHANNEL_PREFIX = debateChannel('');

/**
 * WebSocket `/v1/ws` + Redis pub/sub (CLAUDE.md §6). Public: no auth, any token is ignored.
 * - Publisher: its own Redis connection with no offline queue, so a down Redis fails fast.
 * - Subscriber: one connection per process, psubscribe `debate:*`, fans out to local sockets.
 */
export const realtimePlugin = fp(async (app: FastifyInstance, opts: { redisUrl: string; enabled: boolean }) => {
  if (!opts.enabled) return;

  const pub = new Redis(opts.redisUrl, PUBLISHER_REDIS_OPTIONS);
  const sub = new Redis(opts.redisUrl, { maxRetriesPerRequest: null });
  pub.on('error', (err) => app.log.warn({ err }, 'realtime publisher redis error'));
  sub.on('error', (err) => app.log.warn({ err }, 'realtime subscriber redis error'));

  const hub = createHub(MAX_SUBSCRIPTIONS_PER_SOCKET);
  sub.on('pmessage', (_pattern: string, channel: string, message: string) => {
    if (channel.startsWith(CHANNEL_PREFIX)) hub.deliver(channel.slice(CHANNEL_PREFIX.length), message);
  });
  // ioredis re-subscribes on reconnect by itself.
  sub.psubscribe(`${CHANNEL_PREFIX}*`).catch((err: unknown) => app.log.warn({ err }, 'realtime psubscribe failed'));

  const publisher = createRedisPublisher(pub, app.log);
  setPublisher(publisher.publish);

  const sockets = new Set<LiveSocket>();
  const heartbeat = setInterval(() => {
    for (const s of sockets) s.beat();
  }, HEARTBEAT_MS);

  await app.register(websocket, { options: { maxPayload: MAX_PAYLOAD_BYTES } });
  app.get('/v1/ws', { websocket: true }, (socket) => {
    const live = attachSocket(socket, hub, app.log, () => sockets.delete(live));
    sockets.add(live);
  });

  app.addHook('onClose', async () => {
    clearInterval(heartbeat);
    publisher.close();
    setPublisher(() => {});
    pub.disconnect();
    sub.disconnect();
  });
});
