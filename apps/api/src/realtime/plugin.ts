import websocket from '@fastify/websocket';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { Redis } from 'ioredis';
import { debates } from '@consensus/db';
import { debateChannel } from '@consensus/shared';
import { eq } from 'drizzle-orm';
import { countsColumns } from '../services/debateGuard';
import { setPublisher } from '../services/events';
import { attachSocket, HEARTBEAT_MS, type LiveSocket } from './connection';
import { createHub } from './hub';
import { createRedisPublisher, PUBLISHER_REDIS_OPTIONS } from './publisher';

/** A phone with many debate tabs open is fine; a script subscribing to everything is not. */
export const MAX_SUBSCRIPTIONS_PER_SOCKET = 20;
/**
 * Open sockets per client IP. Generous, because a demo room shares one Wi-Fi NAT IP;
 * it only stops a script from opening thousands. Handshakes also count against the
 * global rate limit, so register this plugin after rateLimitPlugin (see app.ts).
 */
export const MAX_SOCKETS_PER_IP = 100;
/** Client messages are tiny JSON objects. */
const MAX_PAYLOAD_BYTES = 1024;
/** `debate:` — derived so it can't drift from the shared channel name. */
const CHANNEL_PREFIX = debateChannel('');

/**
 * WebSocket `/v1/ws` + Redis pub/sub (CLAUDE.md §6). Public: no auth, any token is ignored.
 * - Publisher: its own Redis connection with no offline queue, so a down Redis fails fast.
 * - Subscriber: one connection per process, psubscribe `debate:*`, fans out to local sockets.
 * - While the subscriber is down, sockets would be open but deaf. So we close them (1013) and
 *   refuse new ones (503): clients then see "disconnected" and poll until it is back.
 */
export const realtimePlugin = fp(async (app: FastifyInstance, opts: { redisUrl: string; enabled: boolean }) => {
  if (!opts.enabled) return;

  const pub = new Redis(opts.redisUrl, PUBLISHER_REDIS_OPTIONS);
  // We resubscribe ourselves on each 'ready', so we know exactly when events flow again.
  const sub = new Redis(opts.redisUrl, {
    maxRetriesPerRequest: null,
    autoResubscribe: false,
    connectionName: 'consensus-realtime-sub',
  });
  pub.on('error', (err) => app.log.warn({ err }, 'realtime publisher redis error'));
  sub.on('error', (err) => app.log.warn({ err }, 'realtime subscriber redis error'));

  const hub = createHub(MAX_SUBSCRIPTIONS_PER_SOCKET);
  sub.on('pmessage', (_pattern: string, channel: string, message: string) => {
    if (channel.startsWith(CHANNEL_PREFIX)) hub.deliver(channel.slice(CHANNEL_PREFIX.length), message);
  });

  const readCounts = async (debateId: string) => {
    const [row] = await app.db.select(countsColumns).from(debates).where(eq(debates.id, debateId));
    return row ?? null;
  };
  const publisher = createRedisPublisher(pub, app.log, readCounts);
  setPublisher(publisher.publish);

  const sockets = new Set<LiveSocket>();
  const perIp = new Map<string, number>();

  /** True only while the subscriber is connected AND subscribed: events can reach sockets. */
  let listening = false;
  sub.on('ready', () => {
    sub.psubscribe(`${CHANNEL_PREFIX}*`).then(
      () => {
        listening = true;
      },
      (err: unknown) => app.log.warn({ err }, 'realtime psubscribe failed'),
    );
  });
  sub.on('close', () => {
    if (!listening) return;
    listening = false;
    app.log.warn({ sockets: sockets.size }, 'realtime subscriber lost: closing sockets until it is back');
    for (const s of sockets) s.drop();
  });
  const heartbeat = setInterval(() => {
    for (const s of sockets) s.beat();
  }, HEARTBEAT_MS);

  await app.register(websocket, { options: { maxPayload: MAX_PAYLOAD_BYTES } });
  const admit = async (req: FastifyRequest, reply: FastifyReply) => {
    // Runs before the upgrade: the handshake fails, no socket opens.
    if (!listening) return reply.code(503).header('retry-after', '5').send();
    if ((perIp.get(req.ip) ?? 0) >= MAX_SOCKETS_PER_IP) {
      return reply.code(429).header('retry-after', '30').send({ code: 'RATE_LIMITED', message: 'Too many live connections' });
    }
  };
  app.get('/v1/ws', { websocket: true, preValidation: admit }, (socket, req) => {
    const ip = req.ip;
    perIp.set(ip, (perIp.get(ip) ?? 0) + 1);
    const live = attachSocket(socket, hub, app.log, () => {
      sockets.delete(live);
      const left = (perIp.get(ip) ?? 1) - 1;
      if (left > 0) perIp.set(ip, left);
      else perIp.delete(ip);
    });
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
