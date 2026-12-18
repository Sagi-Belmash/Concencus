import { z } from 'zod';
import { LIMITS } from '../constants';
import { idSchema, sideSchema, timestampSchema } from './common';
import { debateCountsSchema } from './debates';

/** POST /debates/:id/stance (first vote only; header Idempotency-Key) */
export const stanceBodySchema = z.object({ side: sideSchema }).strict();
export type StanceBody = z.infer<typeof stanceBodySchema>;

/** 201 for POST /stance */
export const stanceResponseSchema = z.object({
  debateId: idSchema,
  myStance: sideSchema,
  counts: debateCountsSchema,
});
export type StanceResponse = z.infer<typeof stanceResponseSchema>;

/** POST /debates/:id/mind-change (header Idempotency-Key). Target side = credited post's authorSide. */
export const mindChangeBodySchema = z
  .object({
    creditedArgumentId: idSchema,
    note: z.string().trim().min(1).max(LIMITS.note).optional(),
  })
  .strict();
export type MindChangeBody = z.infer<typeof mindChangeBodySchema>;

/** 200 for POST /mind-change */
export const mindChangeResponseSchema = z.object({
  debateId: idSchema,
  fromSide: sideSchema,
  myStance: sideSchema,
  counts: debateCountsSchema,
  creditedArgumentId: idSchema,
  /** The credited post's new persuadedCount. */
  creditedPersuadedCount: z.number().int().nonnegative(),
  nextMindChangeAt: timestampSchema,
});
export type MindChangeResponse = z.infer<typeof mindChangeResponseSchema>;
