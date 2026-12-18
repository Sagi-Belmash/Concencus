import type { Category } from '@consensus/shared';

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
