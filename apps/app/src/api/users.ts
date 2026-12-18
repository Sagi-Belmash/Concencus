import type { Me, PublicProfile } from '@consensus/shared';
import { mockProfile } from '@consensus/shared/mocks';
import { api } from './client';
import { USE_MOCKS } from './config';
import { mockDb } from './mock/db';
import { respond } from './mock/respond';

export function getMe(): Promise<Me> {
  if (USE_MOCKS) return respond(() => mockDb.getMe());
  return api('GET', '/me');
}

export function getProfile(username: string): Promise<PublicProfile> {
  if (USE_MOCKS) return respond(() => mockProfile(username));
  return api('GET', `/users/${encodeURIComponent(username)}`);
}
