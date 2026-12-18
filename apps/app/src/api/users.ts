import type { DataExport, Me, PatchMeBody, PublicProfile } from '@consensus/shared';
import { mockExport, mockProfile } from '@consensus/shared/mocks';
import { api } from './client';
import { USE_MOCKS } from './config';
import { mockDb } from './mock/db';
import { fail, respond } from './mock/respond';

let mockDeleted = false;

export function getMe(): Promise<Me> {
  if (USE_MOCKS) return respond(() => (mockDeleted ? fail('UNAUTHENTICATED') : mockDb.getMe()));
  return api('GET', '/me');
}

export function getProfile(username: string): Promise<PublicProfile> {
  if (USE_MOCKS) {
    return respond(() => {
      const p = mockProfile(username);
      if (!p) return null;
      return { ...p, blockedByMe: mockDb.getMe().blockedUsers.some((b) => b.id === p.id) };
    });
  }
  return api('GET', `/users/${encodeURIComponent(username)}`);
}

export function patchMe(body: PatchMeBody): Promise<Me> {
  if (USE_MOCKS) {
    return respond(() => {
      const { avatarKey: _avatarKey, ...rest } = body;
      const changes = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined));
      const next: Me = { ...mockDb.getMe(), ...changes };
      mockDb.putMe(next);
      return next;
    });
  }
  return api('PATCH', '/me', { body });
}

export function deleteMe(): Promise<void> {
  if (USE_MOCKS) {
    return respond(() => {
      mockDeleted = true;
    });
  }
  return api('DELETE', '/me');
}

export function exportMe(): Promise<DataExport> {
  if (USE_MOCKS) return respond(() => ({ ...mockExport(), user: { ...mockDb.getMe() } }));
  return api('GET', '/me/export');
}
