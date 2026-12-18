import type { Argument } from '@consensus/shared';
import { describe, expect, it } from 'vitest';
import { buildThread, countNodes } from './buildThread';

const post = (id: string, parentId: string | null, depth = 3): Argument => ({
  id,
  debateId: 'd',
  parentId,
  rootId: 'r',
  depth,
  author: { id: null, username: null, displayName: 'x', avatarUrl: null },
  authorSide: 'A',
  authorChangedSide: false,
  body: id,
  imageUrl: null,
  helpfulCount: 0,
  persuadedCount: 0,
  replyCount: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  editedAt: null,
  viewer: { markedHelpful: false, credited: false, isMine: false },
});

describe('buildThread', () => {
  it('nests by parentId with levels relative to the root, keeping order', () => {
    const tree = buildThread('root', [post('a', 'root'), post('b', 'root'), post('a1', 'a'), post('a1x', 'a1')]);
    expect(tree.map((n) => n.post.id)).toEqual(['a', 'b']);
    expect(tree[0].children[0].post.id).toBe('a1');
    expect(tree[0].children[0].level).toBe(2);
    expect(tree[0].children[0].children[0].level).toBe(3);
  });

  it('drops levels past the max and orphans', () => {
    const items = [post('a', 'root'), post('b', 'a'), post('c', 'b'), post('d', 'c'), post('o', 'missing')];
    const tree = buildThread('root', items);
    expect(tree[0].children[0].children[0].post.id).toBe('c');
    expect(tree[0].children[0].children[0].children).toEqual([]);
    expect(tree).toHaveLength(1);
  });
});

describe('countNodes', () => {
  it('counts every reply shown, not just direct ones', () => {
    const tree = buildThread('root', [post('a', 'root'), post('a1', 'a'), post('a1x', 'a1')]);
    expect(countNodes(tree)).toBe(3);
    expect(countNodes([])).toBe(0);
  });
});
