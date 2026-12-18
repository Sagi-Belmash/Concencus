import type {
  Argument,
  ArgumentSort,
  ArgumentsPage,
  CreateArgumentBody,
  HelpfulResponse,
  Side,
} from '@consensus/shared';
import { MAX_REPLY_DEPTH } from '@consensus/shared';
import { api, newIdempotencyKey } from './client';
import { USE_MOCKS } from './config';
import { mockDb } from './mock/db';
import { fail, respond } from './mock/respond';
import { viewPost } from './mock/viewer';
import { assertWritable } from './votes';

export function getArguments(
  debateId: string,
  side: Side,
  sort: ArgumentSort,
  cursor?: string,
): Promise<ArgumentsPage> {
  if (USE_MOCKS) {
    return respond(() => {
      const stance = mockDb.getDebate(debateId)?.myStance ?? null;
      const page = mockDb.arguments(debateId, side, sort);
      return { ...page, items: page.items.map((p) => viewPost(p, stance)) };
    });
  }
  return api('GET', `/debates/${debateId}/arguments`, { query: { side, sort, cursor } });
}

function mockPost(debateId: string, parent: Argument | null, body: CreateArgumentBody): Argument | null {
  const d = mockDb.getDebate(debateId);
  if (!d) return null;
  assertWritable(d);
  if (!d.myStance) return fail('NO_STANCE');
  const me = mockDb.getMe();
  const id = newIdempotencyKey();
  const post: Argument = {
    id,
    debateId,
    parentId: parent?.id ?? null,
    rootId: parent?.rootId ?? id,
    depth: parent ? Math.min(parent.depth + 1, MAX_REPLY_DEPTH) : 0,
    author: { id: me.id, username: me.username, displayName: me.displayName, avatarUrl: me.avatarUrl },
    authorSide: d.myStance,
    authorChangedSide: false,
    body: body.body.trim(),
    imageUrl: null,
    helpfulCount: 0,
    persuadedCount: 0,
    replyCount: 0,
    createdAt: new Date().toISOString(),
    editedAt: null,
    viewer: { markedHelpful: false, credited: false, isMine: true },
  };
  mockDb.addPost(post);
  if (parent) mockDb.putPost({ ...parent, replyCount: parent.replyCount + 1 });
  else mockDb.putDebate({ ...d, counts: { ...d.counts, argumentCount: d.counts.argumentCount + 1 } });
  return post;
}

export function createArgument(debateId: string, body: CreateArgumentBody): Promise<Argument> {
  if (USE_MOCKS) return respond(() => mockPost(debateId, null, body));
  return api('POST', `/debates/${debateId}/arguments`, { body });
}

export function createReply(parentId: string, body: CreateArgumentBody): Promise<Argument> {
  if (USE_MOCKS) {
    return respond(() => {
      const parent = mockDb.getPost(parentId);
      return parent ? mockPost(parent.debateId, parent, body) : null;
    });
  }
  return api('POST', `/arguments/${parentId}/replies`, { body });
}

function mockHelpful(argumentId: string, on: boolean): HelpfulResponse | null {
  const post = mockDb.getPost(argumentId);
  if (!post) return null;
  if (!mockDb.getDebate(post.debateId)?.myStance) fail('NO_STANCE');
  if (mockDb.isBlocked(post.author.id)) fail('BLOCKED');
  const changed = post.viewer.markedHelpful !== on;
  const helpfulCount = Math.max(0, post.helpfulCount + (changed ? (on ? 1 : -1) : 0));
  mockDb.putPost({ ...post, helpfulCount, viewer: { ...post.viewer, markedHelpful: on } });
  return { argumentId, helpfulCount, markedHelpful: on };
}

export function setHelpful(argumentId: string, on: boolean): Promise<HelpfulResponse> {
  if (USE_MOCKS) return respond(() => mockHelpful(argumentId, on));
  return api(on ? 'PUT' : 'DELETE', `/arguments/${argumentId}/reactions/helpful`);
}
