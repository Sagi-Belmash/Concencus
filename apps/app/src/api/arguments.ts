import type { ArgumentSort, ArgumentsPage, Side } from '@consensus/shared';
import { api } from './client';
import { USE_MOCKS } from './config';
import { mockDb } from './mock/db';
import { respond } from './mock/respond';

export function getArguments(
  debateId: string,
  side: Side,
  sort: ArgumentSort,
  cursor?: string,
): Promise<ArgumentsPage> {
  if (USE_MOCKS) return respond(() => mockDb.arguments(debateId, side, sort));
  return api('GET', `/debates/${debateId}/arguments`, { query: { side, sort, cursor } });
}
