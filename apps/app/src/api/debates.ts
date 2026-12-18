import type {
  CategoriesResponse,
  CreateDebateBody,
  DebateDetail,
  FeedPage,
  FeedSort,
  PatchDebateBody,
  SimilarResponse,
} from '@consensus/shared';
import { DAILY_DEBATE_LIMIT, EDIT_WINDOW_MS, END_OPTION_MS } from '@consensus/shared';
import { mockCategories, mockSimilar } from '@consensus/shared/mocks';
import { api, newIdempotencyKey } from './client';
import { USE_MOCKS } from './config';
import { mockDb } from './mock/db';
import { fail, respond } from './mock/respond';
import { viewDebate } from './mock/viewer';

export function getCategories(): Promise<CategoriesResponse> {
  if (USE_MOCKS) return respond(mockCategories);
  return api('GET', '/categories');
}

export function getFeed(sort: FeedSort, category: string | null, tag: string | null, cursor?: string): Promise<FeedPage> {
  if (USE_MOCKS) return respond(() => mockDb.feed(sort, category, tag));
  return api('GET', '/debates', { query: { sort, category, tag, cursor } });
}

export function getDebate(id: string): Promise<DebateDetail> {
  if (USE_MOCKS) return respond(() => viewDebate(mockDb.getDebate(id)));
  return api('GET', `/debates/${id}`);
}

export function getSimilar(title: string): Promise<SimilarResponse> {
  if (USE_MOCKS) return respond(() => mockSimilar(title));
  return api('GET', '/debates/similar', { query: { title } });
}

function mockCreateDebate(body: CreateDebateBody): DebateDetail {
  const me = mockDb.getMe();
  if (me.debatesCreatedToday >= DAILY_DEBATE_LIMIT) fail('DAILY_LIMIT');
  const category = mockCategories().items.find((c) => c.id === body.categoryId);
  if (!category) fail('VALIDATION');
  const now = Date.now();
  const endMs = END_OPTION_MS[body.endsIn];
  const debate: DebateDetail = {
    id: newIdempotencyKey(),
    title: body.title,
    description: body.description ? body.description : null,
    sideALabel: body.sideALabel,
    sideBLabel: body.sideBLabel,
    tags: body.tags,
    category,
    author: { id: me.id, username: me.username, displayName: me.displayName, avatarUrl: me.avatarUrl },
    status: 'open',
    counts: { votesA: 0, votesB: 0, changesToA: 0, changesToB: 0, argumentCount: 0 },
    mindsChanged: 0,
    endsAt: endMs === null ? null : new Date(now + endMs).toISOString(),
    createdAt: new Date(now).toISOString(),
    editedAt: null,
    myStance: null,
    nextMindChangeAt: null,
    editableUntil: new Date(now + EDIT_WINDOW_MS).toISOString(),
    argumentCountA: 0,
    argumentCountB: 0,
    labelsLocked: false,
    isMine: true,
    result: null,
  };
  mockDb.addDebate(debate);
  mockDb.putMe({ ...me, debatesCreatedToday: me.debatesCreatedToday + 1 });
  return debate;
}

export function createDebate(body: CreateDebateBody): Promise<DebateDetail> {
  if (USE_MOCKS) return respond(() => mockCreateDebate(body));
  return api('POST', '/debates', { body });
}

function mockPatchDebate(id: string, body: PatchDebateBody): DebateDetail | null {
  const d = mockDb.getDebate(id);
  if (!d) return null;
  if (!d.isMine) fail('FORBIDDEN');
  if (Date.now() > new Date(d.editableUntil).getTime()) fail('EDIT_WINDOW_PASSED');
  const touchesLabels = body.sideALabel !== undefined || body.sideBLabel !== undefined;
  if (touchesLabels && (d.labelsLocked || d.counts.votesA + d.counts.votesB > 0)) {
    fail('VALIDATION');
  }
  const next: DebateDetail = {
    ...d,
    title: body.title ?? d.title,
    description: body.description === undefined ? d.description : body.description || null,
    sideALabel: body.sideALabel ?? d.sideALabel,
    sideBLabel: body.sideBLabel ?? d.sideBLabel,
    tags: body.tags ?? d.tags,
    editedAt: new Date().toISOString(),
  };
  mockDb.putDebate(next);
  return next;
}

export function patchDebate(id: string, body: PatchDebateBody): Promise<DebateDetail> {
  if (USE_MOCKS) return respond(() => mockPatchDebate(id, body));
  return api('PATCH', `/debates/${id}`, { body });
}
