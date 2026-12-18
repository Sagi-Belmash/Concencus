import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().default('postgres://consensus:consensus@localhost:5432/consensus'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  CORS_ORIGIN: z.string().default('*'),
  CLERK_SECRET_KEY: z.string().optional(),
  CLERK_PUBLISHABLE_KEY: z.string().optional(),
  // Optional PEM public key: verifies Clerk session tokens without a network call.
  CLERK_JWT_KEY: z.string().optional(),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  R2_PUBLIC_URL: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
  // Read directly by plugins/authStub.ts; '1' enables the x-user-id stub outside production.
  AUTH_STUB: z.string().optional(),
});

export type Env = z.infer<typeof schema>;

// Local defaults are for dev/test only; production must set real URLs.
if (process.env.NODE_ENV === 'production') {
  for (const key of ['DATABASE_URL', 'REDIS_URL'] as const) {
    if (!process.env[key]) throw new Error(`${key} must be set in production`);
  }
}

export const env: Env = schema.parse(process.env);
