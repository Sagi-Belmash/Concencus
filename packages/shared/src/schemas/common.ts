import { z } from 'zod';
import { SIDES } from '../constants';

export const sideSchema = z.enum(SIDES);
export const idSchema = z.uuid();
/** ISO-8601 UTC timestamp string, e.g. 2026-12-18T10:00:00.000Z */
export const timestampSchema = z.iso.datetime();
/** Opaque pagination cursor. Clients pass it back verbatim. */
export const cursorSchema = z.string().min(1).max(512);

export const paginationQuerySchema = z.object({
  cursor: cursorSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

/** Every list endpoint returns `{ items, nextCursor }`; nextCursor null = last page. */
export const paginated = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    nextCursor: cursorSchema.nullable(),
  });

export type Paginated<T> = { items: T[]; nextCursor: string | null };

/** Friendly form errors. Leave out to keep Zod's defaults (API VALIDATION messages). */
export type TextMessages = { required?: string; tooLong?: string };

/** "Max 120 characters", the standard too-long message for forms. */
export const maxCharsMessage = (max: number) => `Max ${max} characters`;

/** Trimmed non-empty plain text, max `max` chars. */
export const text = (max: number, messages: TextMessages = {}) =>
  z
    .string()
    .trim()
    .min(1, messages.required === undefined ? undefined : { message: messages.required })
    .max(max, messages.tooLong === undefined ? undefined : { message: messages.tooLong });

/** Route params */
export const idParamsSchema = z.object({ id: idSchema });
export const userIdParamsSchema = z.object({ userId: idSchema });
export const usernameParamsSchema = z.object({ username: z.string().min(1).max(64) });
