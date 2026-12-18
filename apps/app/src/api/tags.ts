import type { TagsResponse } from '@consensus/shared';
import { mockTags } from '@consensus/shared/mocks';
import { api } from './client';
import { USE_MOCKS } from './config';
import { respond } from './mock/respond';

/** GET /tags: prefix matches for q, or the most popular tags when q is empty. */
export function getTags(q: string): Promise<TagsResponse> {
  if (USE_MOCKS) return respond(() => mockTags(q || undefined));
  return api('GET', '/tags', { query: { q } });
}
