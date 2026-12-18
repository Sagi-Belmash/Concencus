import { ERROR_HTTP_STATUS, type ErrorCode } from '@consensus/shared';
import { ApiError } from '../client';

const DELAY_MS = 250;

/** Resolve like a network call; null → NOT_FOUND. */
export async function respond<T>(fn: () => T | null): Promise<T> {
  await new Promise((r) => setTimeout(r, DELAY_MS));
  const value = fn();
  if (value === null) throw new ApiError('NOT_FOUND', 'Not found', 404);
  return value;
}

export function fail(code: ErrorCode, message: string = code): never {
  throw new ApiError(code, message, ERROR_HTTP_STATUS[code]);
}
