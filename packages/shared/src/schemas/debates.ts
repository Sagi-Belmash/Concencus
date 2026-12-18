import { z } from 'zod';
import { DEBATE_STATUSES, END_OPTIONS, FEED_SORTS, LIMITS } from '../constants';
import { argumentSchema } from './arguments';
import { categorySchema } from './categories';
import { tagSchema, tagsSchema } from './tags';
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

export const debateStatusSchema = z.enum(DEBATE_STATUSES);
export const feedSortSchema = z.enum(FEED_SORTS);
export const endOptionSchema = z.enum(END_OPTIONS);

/** The live numbers. Sent in GET /debates/:id, vote/mind-change responses and `counts.updated`. */
export const debateCountsSchema = z.object({
  votesA: z.number().int().nonnegative(),
  votesB: z.number().int().nonnegative(),
  changesToA: z.number().int().nonnegative(),
  changesToB: z.number().int().nonnegative(),
  argumentCount: z.number().int().nonnegative(),
});
export type DebateCounts = z.infer<typeof debateCountsSchema>;

/** Feed card. mindsChanged = changesToA + changesToB (convenience for the hero counter). */
export const debateSummarySchema = z.object({
  id: idSchema,
  title: z.string(),
  sideALabel: z.string(),
  sideBLabel: z.string(),
  category: categorySchema.nullable(),
  /** Hashtags, normalised (no `#`), sorted by name. */
  tags: z.array(z.string()),
  author: userRefSchema,
  status: debateStatusSchema,
  counts: debateCountsSchema,
  mindsChanged: z.number().int().nonnegative(),
  endsAt: timestampSchema.nullable(),
  createdAt: timestampSchema,
});
export type DebateSummary = z.infer<typeof debateSummarySchema>;

/** §2.10 result card, present only when status = 'closed'. */
export const debateResultSchema = z.object({
  votesA: z.number().int().nonnegative(),
  votesB: z.number().int().nonnegative(),
  winner: z.enum(['A', 'B', 'tie']),
  mindsChanged: z.number().int().nonnegative(),
  mostPersuasive: argumentSchema.nullable(),
  closedAt: timestampSchema,
});
export type DebateResult = z.infer<typeof debateResultSchema>;

/** GET /debates/:id */
export const debateDetailSchema = debateSummarySchema.extend({
  description: z.string().nullable(),
  editedAt: timestampSchema.nullable(),
  /** Viewer's side, null when signed out or not voted. Private: only ever the viewer's own. */
  myStance: sideSchema.nullable(),
  /** Earliest time the viewer may change their mind again; null = allowed now (or no stance). */
  nextMindChangeAt: timestampSchema.nullable(),
  /** Title/description editable by the author until this time (created_at + 10 min). */
  editableUntil: timestampSchema,
  /**
   * Visible top-level arguments per side (no replies), for the column headers and side switcher.
   * Hides authors blocked either way, so it matches the viewer's argument lists.
   */
  argumentCountA: z.number().int().nonnegative(),
  argumentCountB: z.number().int().nonnegative(),
  /** Side labels lock at the first vote. */
  labelsLocked: z.boolean(),
  isMine: z.boolean(),
  result: debateResultSchema.nullable(),
});
export type DebateDetail = z.infer<typeof debateDetailSchema>;

/** GET /debates?sort=trending|new|top&category=<slug>&cursor= */
export const feedQuerySchema = paginationQuerySchema.extend({
  sort: feedSortSchema.default('trending'),
  /** Category slug. */
  category: z.string().min(1).max(64).optional(),
  /** Hashtag, normalised like on create (`#Pizza` → `pizza`). Combines with category. */
  tag: tagSchema.optional(),
});
export type FeedQuery = z.infer<typeof feedQuerySchema>;
export const feedPageSchema = paginated(debateSummarySchema);
export type FeedPage = z.infer<typeof feedPageSchema>;

/** Form fields shared by create + edit, with friendly messages (the app shows them as-is). */
const titleField = text(LIMITS.title, { required: 'Write a question', tooLong: maxCharsMessage(LIMITS.title) });
const descriptionField = z.string().trim().max(LIMITS.description, { message: maxCharsMessage(LIMITS.description) });
const sideALabelField = text(LIMITS.sideLabel, { required: 'Name side A', tooLong: maxCharsMessage(LIMITS.sideLabel) });
const sideBLabelField = text(LIMITS.sideLabel, { required: 'Name side B', tooLong: maxCharsMessage(LIMITS.sideLabel) });

const labelsDiffer = (a?: string, b?: string) =>
  a === undefined || b === undefined || a.toLowerCase() !== b.toLowerCase();
const LABELS_DIFFER = { message: 'Side labels must be different', path: ['sideBLabel'] };

/**
 * Plain object form of the create body, without refinements. Use this when you need
 * .pick()/.omit()/.extend() (e.g. form step schemas); Zod 4 forbids those on refined schemas.
 */
export const createDebateFieldsSchema = z
  .object({
    title: titleField,
    description: descriptionField.optional(),
    sideALabel: sideALabelField,
    sideBLabel: sideBLabelField,
    categoryId: z.number().int().positive(),
    endsIn: endOptionSchema.default('none'),
    tags: tagsSchema.default([]),
  })
  .strict();

/** POST /debates → 201 DebateDetail */
export const createDebateBodySchema = createDebateFieldsSchema.refine(
  (b) => labelsDiffer(b.sideALabel, b.sideBLabel),
  LABELS_DIFFER,
);
export type CreateDebateBody = z.infer<typeof createDebateBodySchema>;
export type CreateDebateInput = z.input<typeof createDebateBodySchema>;

/** Plain object form of the patch body (all keys optional), without refinements. */
export const patchDebateFieldsSchema = z
  .object({
    title: titleField,
    description: descriptionField.nullable(),
    sideALabel: sideALabelField,
    sideBLabel: sideBLabelField,
    /** Replaces the whole set. Allowed in the edit window, even after the first vote. */
    tags: tagsSchema,
  })
  .partial()
  .strict();

/**
 * PATCH /debates/:id (author, within 10 min). Side labels only while no votes exist.
 * Needs at least one key. If only one label is sent, the server checks it against the stored other label.
 */
export const patchDebateBodySchema = patchDebateFieldsSchema
  .refine((b) => Object.keys(b).length > 0, { message: 'Nothing to update' })
  .refine((b) => labelsDiffer(b.sideALabel, b.sideBLabel), LABELS_DIFFER);
export type PatchDebateBody = z.infer<typeof patchDebateBodySchema>;

/** GET /debates/similar?title= */
export const similarQuerySchema = z.object({ title: z.string().trim().min(3).max(LIMITS.title) });
export const similarDebateSchema = z.object({
  id: idSchema,
  title: z.string(),
  sideALabel: z.string(),
  sideBLabel: z.string(),
  counts: debateCountsSchema,
  /** pg_trgm similarity 0..1; only items > SIMILARITY_THRESHOLD are returned. */
  similarity: z.number().min(0).max(1),
});
export type SimilarDebate = z.infer<typeof similarDebateSchema>;
export const similarResponseSchema = z.object({ items: z.array(similarDebateSchema) });
export type SimilarResponse = z.infer<typeof similarResponseSchema>;
