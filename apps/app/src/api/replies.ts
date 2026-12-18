import type { RepliesPage } from '@consensus/shared';
import { api } from './client';
import { USE_MOCKS } from './config';
import { mockDb } from './mock/db';
import { respond } from './mock/respond';
import { viewReplies } from './mock/viewer';

export function getReplies(argumentId: string, cursor?: string): Promise<RepliesPage> {
  if (USE_MOCKS) {
    return respond(() => {
      const page = mockDb.replies(argumentId);
      return viewReplies(page, page ? (mockDb.getDebate(page.parent.debateId)?.myStance ?? null) : null);
    });
  }
  return api('GET', `/arguments/${argumentId}/replies`, { query: { cursor } });
}
