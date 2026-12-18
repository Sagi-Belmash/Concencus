import type { RepliesPage } from '@consensus/shared';
import { api } from './client';
import { USE_MOCKS } from './config';
import { mockDb } from './mock/db';
import { respond } from './mock/respond';

export function getReplies(argumentId: string, cursor?: string): Promise<RepliesPage> {
  if (USE_MOCKS) return respond(() => mockDb.replies(argumentId));
  return api('GET', `/arguments/${argumentId}/replies`, { query: { cursor } });
}
