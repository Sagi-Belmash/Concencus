/** Structured logger the job processors get (Fastify's `app.log` fits it). */
export type JobLogger = {
  info: (obj: unknown, msg?: string) => void;
  warn: (obj: unknown, msg?: string) => void;
  error: (obj: unknown, msg?: string) => void;
};

export const MINUTE_MS = 60 * 1000;
