import { MAX_TAGS_PER_DEBATE, TAG_MESSAGES, tagSchema, type Category } from '@consensus/shared';

const tagBody = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}_]/gu, '');

export function hashtag(name: string): string {
  return `#${tagBody(name)}`;
}

export function matchCategories(query: string, categories: Category[]): Category[] {
  const q = tagBody(query);
  if (!q) return categories;
  const hits = categories.filter((c) => tagBody(c.name).includes(q) || tagBody(c.slug).includes(q));
  const starts = (c: Category) => (tagBody(c.name).startsWith(q) ? 0 : 1);
  return hits.sort((a, b) => starts(a) - starts(b));
}

export type ParsedTag = { tag: string; error?: undefined } | { tag?: undefined; error: string };

/** Normalise one typed tag with the shared rules (`'#Pizza'` → `'pizza'`), or return its friendly error. */
export function parseTag(raw: string): ParsedTag {
  const r = tagSchema.safeParse(raw);
  return r.success ? { tag: r.data } : { error: r.error.issues[0]?.message ?? 'Invalid tag' };
}

/** Autocomplete prefix for GET /tags: `' #Piz'` → `'piz'`. */
export function tagPrefix(raw: string): string {
  return raw.trim().replace(/^#/, '').toLowerCase().normalize('NFC');
}

/** Split typed text on spaces/commas: finished tags plus the part still being typed. */
export function splitTagInput(text: string): { done: string[]; rest: string } {
  const parts = text.split(/[\s,]+/);
  const rest = parts.pop() ?? '';
  return { done: parts.filter((p) => p !== '' && p !== '#'), rest };
}

/** Add typed tags to a list: normalised, deduped, capped. Returns the first error and the raw text that failed. */
export function addTags(current: string[], raws: string[]): { tags: string[]; error?: string; failed?: string } {
  const tags = [...current];
  for (const raw of raws) {
    const p = parseTag(raw);
    if (p.error !== undefined) return { tags, error: p.error, failed: raw };
    if (tags.includes(p.tag)) continue;
    if (tags.length >= MAX_TAGS_PER_DEBATE) return { tags, error: TAG_MESSAGES.tooMany, failed: raw };
    tags.push(p.tag);
  }
  return { tags };
}
