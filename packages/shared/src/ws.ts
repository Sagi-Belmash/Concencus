import { z } from 'zod';
import { argumentSchema } from './schemas/arguments';
import { idSchema, sideSchema, timestampSchema } from './schemas/common';
import { debateCountsSchema, debateResultSchema } from './schemas/debates';

/** WebSocket `/v1/ws`. Redis channel per debate: `debate:<id>`. */
export const debateChannel = (debateId: string) => `debate:${debateId}`;

export const clientMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('subscribe'), debateId: idSchema }),
  z.object({ type: z.literal('unsubscribe'), debateId: idSchema }),
  z.object({ type: z.literal('ping') }),
]);
export type ClientMessage = z.infer<typeof clientMessageSchema>;

/**
 * One payload goes to every subscriber, so per-viewer flags are stripped.
 * Clients compute isMine as `argument.author.id === me.id`; markedHelpful/credited start false.
 */
export const broadcastArgumentSchema = argumentSchema.omit({ viewer: true });
export type BroadcastArgument = z.infer<typeof broadcastArgumentSchema>;

export const serverEventSchema = z.discriminatedUnion('type', [
  /** Throttled to 1/s per debate. */
  z.object({ type: z.literal('counts.updated'), debateId: idSchema, counts: debateCountsSchema }),
  /** Only visible posts are broadcast (after moderation passes, or immediately if moderation is async-hide). */
  z.object({ type: z.literal('argument.created'), debateId: idSchema, argument: broadcastArgumentSchema }),
  /** No user identity: votes are private. */
  z.object({
    type: z.literal('mind.changed'),
    debateId: idSchema,
    toSide: sideSchema,
    creditedArgumentId: idSchema,
    creditedPersuadedCount: z.number().int().nonnegative(),
    at: timestampSchema,
  }),
  z.object({ type: z.literal('debate.closed'), debateId: idSchema, result: debateResultSchema }),
  z.object({ type: z.literal('pong') }),
]);
export type ServerEvent = z.infer<typeof serverEventSchema>;
export type ServerEventType = ServerEvent['type'];
