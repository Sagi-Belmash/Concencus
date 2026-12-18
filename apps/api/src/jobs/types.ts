/** Structured logger the job processors get (Fastify's `app.log` fits it). */
export type JobLogger = {
  info: (obj: unknown, msg?: string) => void;
  warn: (obj: unknown, msg?: string) => void;
  error: (obj: unknown, msg?: string) => void;
};

export const MINUTE_MS = 60 * 1000;

/** Redis calls in jobs get this long; the shared client retries forever, so a down Redis would hang the worker. */
export const REDIS_TIMEOUT_MS = 2000;

/** Rejects if `p` hasn't settled within `ms` (the underlying call is not cancelled). */
export function withTimeout<T>(p: Promise<T>, ms = REDIS_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}
