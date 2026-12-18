import type { CategoriesResponse, DebateDetail, FeedPage, FeedSort, SimilarResponse } from '@consensus/shared';
import { mockCategories, mockSimilar } from '@consensus/shared/mocks';
import { api } from './client';
import { USE_MOCKS } from './config';
import { mockDb } from './mock/db';
import { respond } from './mock/respond';

export function getCategories(): Promise<CategoriesResponse> {
  if (USE_MOCKS) return respond(mockCategories);
  return api('GET', '/categories');
}

export function getFeed(sort: FeedSort, category: string | null, cursor?: string): Promise<FeedPage> {
  if (USE_MOCKS) return respond(() => mockDb.feed(sort, category));
  return api('GET', '/debates', { query: { sort, category, cursor } });
}

export function getDebate(id: string): Promise<DebateDetail> {
  if (USE_MOCKS) return respond(() => mockDb.getDebate(id));
  return api('GET', `/debates/${id}`);
}

export function getSimilar(title: string): Promise<SimilarResponse> {
  if (USE_MOCKS) return respond(() => mockSimilar(title));
  return api('GET', '/debates/similar', { query: { title } });
}
