import { z } from 'zod';

export const ERROR_CODES = [
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'VALIDATION',
  'NO_STANCE',
  'ALREADY_VOTED',
  'COOLDOWN_ACTIVE',
  'ALREADY_CREDITED',
  'CANNOT_CREDIT_OWN',
  'WRONG_SIDE_CREDIT',
  'DEBATE_CLOSED',
  'DEBATE_LOCKED',
  'EDIT_WINDOW_PASSED',
  'DAILY_LIMIT',
  'RATE_LIMITED',
  'BLOCKED',
  /** Unhandled server error (500). Message is generic; details go to Sentry, never to the client. */
  'INTERNAL',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
export const errorCodeSchema = z.enum(ERROR_CODES);

export const ERROR_HTTP_STATUS: Record<ErrorCode, number> = {
  VALIDATION: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  BLOCKED: 403,
  NOT_FOUND: 404,
  NO_STANCE: 409,
  ALREADY_VOTED: 409,
  ALREADY_CREDITED: 409,
  DEBATE_CLOSED: 409,
  DEBATE_LOCKED: 409,
  EDIT_WINDOW_PASSED: 409,
  CANNOT_CREDIT_OWN: 422,
  WRONG_SIDE_CREDIT: 422,
  COOLDOWN_ACTIVE: 429,
  DAILY_LIMIT: 429,
  RATE_LIMITED: 429,
  INTERNAL: 500,
};

/** Every error response body: `{ code, message }`. `details` is optional extra data (e.g. retryAt, field issues). */
export const apiErrorSchema = z.object({
  code: errorCodeSchema,
  message: z.string(),
  details: z.record(z.string(), z.unknown()).optional(),
});
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

/** Throw this from services; the API error plugin maps it to `{ code, message }` + ERROR_HTTP_STATUS. */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details: Record<string, unknown> | undefined;

  constructor(code: ErrorCode, message?: string, details?: Record<string, unknown>) {
    super(message ?? code);
    this.name = 'AppError';
    this.code = code;
    this.status = ERROR_HTTP_STATUS[code];
    this.details = details;
  }

  toBody(): ApiErrorBody {
    return this.details
      ? { code: this.code, message: this.message, details: this.details }
      : { code: this.code, message: this.message };
  }
}

export const isAppError = (e: unknown): e is AppError => e instanceof AppError;
