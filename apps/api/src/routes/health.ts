import type { FastifyInstance } from 'fastify';

const CHECK_TIMEOUT_MS = 3000;

async function check(fn: () => Promise<unknown>): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), CHECK_TIMEOUT_MS);
  });
  try {
    await Promise.race([fn(), timeout]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function healthRoutes(app: FastifyInstance) {
  // Liveness: Render's health check. Never touches dependencies, so a DB blip doesn't kill the instance.
  app.get('/health', async () => ({ ok: true, time: new Date().toISOString() }));

  // Readiness: proves Postgres + Redis are reachable. Used by the pinger (also keeps Neon warm).
  app.get('/health/ready', async (_req, reply) => {
    const [db, redis] = await Promise.all([check(() => app.pingDb()), check(() => app.redis.ping())]);
    const ok = db && redis;
    return reply.status(ok ? 200 : 503).send({ ok, db, redis });
  });
}
