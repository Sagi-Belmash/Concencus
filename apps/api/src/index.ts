import { buildApp } from './app.js';
import { env } from './env.js';

const app = await buildApp(env);

// 0.0.0.0 is required on Render (Fastify defaults to localhost only).
await app.listen({ host: '0.0.0.0', port: env.PORT });

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void app.close().then(() => process.exit(0));
  });
}
