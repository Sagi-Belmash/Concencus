import type { BlockedUser, BlockResponse, ReportBody } from '@consensus/shared';
import { api, newIdempotencyKey } from './client';
import { USE_MOCKS } from './config';
import { mockDb } from './mock/db';
import { fail, respond } from './mock/respond';

export function report(body: ReportBody): Promise<{ id: string }> {
  if (USE_MOCKS) return respond(() => ({ id: newIdempotencyKey() }));
  return api('POST', '/reports', { body });
}

/** The full user ref is only needed so mock mode can list the user under Settings → Blocked users. */
export function setBlocked(user: BlockedUser, blocked: boolean): Promise<BlockResponse> {
  if (USE_MOCKS) {
    return respond(() => {
      const me = mockDb.getMe();
      if (user.id === me.id) fail('VALIDATION');
      const others = me.blockedUsers.filter((b) => b.id !== user.id);
      mockDb.putMe({ ...me, blockedUsers: blocked ? [...others, user] : others });
      return { userId: user.id, blocked };
    });
  }
  return api(blocked ? 'PUT' : 'DELETE', `/blocks/${user.id}`);
}
