import { z } from 'zod';
import { ARGUMENT_SORTS, LIMITS, MAX_REPLY_DEPTH } from '../constants';
import {
  idSchema,
  maxCharsMessage,
  paginated,
  paginationQuerySchema,
  sideSchema,
  text,
  timestampSchema,
} from './common';
import { userRefSchema } from './users';

export const argumentSortSchema = z.enum(ARGUMENT_SORTS);

/**
 * One row of `arguments`: a top-level argument (depth 0, parentId null) or a reply (depth 1..3).
 * Hidden/deleted posts are not returned to normal users.
 */
export const argumentSchema = z.object({
  id: idSchema,
  debateId: idSchema,
  parentId: idSchema.nullable(),
  /** Top-level argument of the thread (= id for depth 0). */
  rootId: idSchema,
  depth: z.number().int().min(0).max(MAX_REPLY_DEPTH),
  author: userRefSchema,
  /** Side the author held when posting. Never changes. */
  authorSide: sideSchema,
  /** §2.6: author's current stance differs from authorSide → "author later changed their mind". */
  authorChangedSide: z.boolean(),
  body: z.string(),
  /** Public R2 URL; null when no image or image not yet approved/hidden. */
  imageUrl: z.url().nullable(),
  helpfulCount: z.number().int().nonnegative(),
  persuadedCount: z.number().int().nonnegative(),
  replyCount: z.number().int().nonnegative(),
  createdAt: timestampSchema,
  editedAt: timestampSchema.nullable(),
  /** Per-viewer flags; all false when signed out. */
  viewer: z.object({
    markedHelpful: z.boolean(),
    /** Viewer already credited this post in a mind change. */
    credited: z.boolean(),
    isMine: z.boolean(),
  }),
});
export type Argument = z.infer<typeof argumentSchema>;

/** GET /debates/:id/arguments?side=A&sort=top&cursor= */
export const argumentsQuerySchema = paginationQuerySchema.extend({
  side: sideSchema,
  sort: argumentSortSchema.default('top'),
});
export type ArgumentsQuery = z.infer<typeof argumentsQuerySchema>;
export const argumentsPageSchema = paginated(argumentSchema);
export type ArgumentsPage = z.infer<typeof argumentsPageSchema>;

/**
 * GET /arguments/:id/replies?cursor=
 * Returns descendants of :id up to 3 levels below it, flattened, oldest first.
 * Clients nest by parentId.
 *
 * Depth rule: stored depth = min(parent.depth + 1, MAX_REPLY_DEPTH). Replying to a
 * depth-3 post is allowed and stores depth 3. In the UI, a depth-3 post with
 * replyCount > 0 shows "Continue thread" → /d/[debateId]/t/[thatPostId], which calls
 * this endpoint with that id and nests by parentId.
 */
export const repliesQuerySchema = paginationQuerySchema;
export const repliesPageSchema = paginated(argumentSchema).extend({
  /** The post the replies hang off. */
  parent: argumentSchema,
});
export type RepliesPage = z.infer<typeof repliesPageSchema>;

/** POST /debates/:id/arguments and POST /arguments/:id/replies → 201 Argument */
export const createArgumentBodySchema = z
  .object({
    body: text(LIMITS.body, { required: 'Write something first', tooLong: maxCharsMessage(LIMITS.body) }),
    imageKey: z.string().min(1).max(256).optional(),
  })
  .strict();
export type CreateArgumentBody = z.infer<typeof createArgumentBodySchema>;
export const createReplyBodySchema = createArgumentBodySchema;
export type CreateReplyBody = CreateArgumentBody;

/** PUT/DELETE /arguments/:id/reactions/helpful → 200 */
export const helpfulResponseSchema = z.object({
  argumentId: idSchema,
  helpfulCount: z.number().int().nonnegative(),
  markedHelpful: z.boolean(),
});
export type HelpfulResponse = z.infer<typeof helpfulResponseSchema>;
