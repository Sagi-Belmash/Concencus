import { z } from 'zod';
import { LIMITS, MAX_TAGS_PER_DEBATE, TAG_PATTERN, TAGS_DEFAULT_LIMIT, TAGS_MAX_LIMIT } from '../constants';

/** Friendly form messages (the app shows them as-is). */
export const TAG_MESSAGES = {
  chars: 'Tags use letters, digits, - or _',
  length: `2–${LIMITS.tag} characters`,
  tooMany: `Max ${MAX_TAGS_PER_DEBATE} tags`,
} as const;

const dropHash = (s: string) => (s.startsWith('#') ? s.slice(1) : s);

/** Trim → drop one leading `#` → lowercase → NFC. Shared by tags and the /tags prefix. */
const normalisedTag = () => z.string().trim().overwrite(dropHash).toLowerCase().normalize('NFC');

/** One hashtag. `'#Pizza '` → `'pizza'`. */
export const tagSchema = normalisedTag()
  .min(2, { message: TAG_MESSAGES.length })
  .max(LIMITS.tag, { message: TAG_MESSAGES.length })
  .regex(TAG_PATTERN, { message: TAG_MESSAGES.chars });

/** A debate's tags: each normalised, duplicates removed (first one wins), max MAX_TAGS_PER_DEBATE. */
export const tagsSchema = z
  .array(tagSchema)
  .overwrite((tags) => [...new Set(tags)])
  .max(MAX_TAGS_PER_DEBATE, { message: TAG_MESSAGES.tooMany });

/** GET /tags?q=&limit=. With q: prefix match (autocomplete). Without q (or empty): most popular. */
export const tagsQuerySchema = z.object({
  q: normalisedTag().max(LIMITS.tag).optional(),
  limit: z.coerce.number().int().min(1).max(TAGS_MAX_LIMIT).default(TAGS_DEFAULT_LIMIT),
});
export type TagsQuery = z.infer<typeof tagsQuerySchema>;

/** Only tags on at least one non-removed debate. Ordered by debateCount desc, then name. */
export const tagStatSchema = z.object({
  name: z.string(),
  debateCount: z.number().int().positive(),
});
export type TagStat = z.infer<typeof tagStatSchema>;
export const tagsResponseSchema = z.object({ items: z.array(tagStatSchema) });
export type TagsResponse = z.infer<typeof tagsResponseSchema>;
