import { type Argument, MAX_REPLY_DEPTH } from '@consensus/shared';

export type ThreadNode = { post: Argument; level: number; children: ThreadNode[] };

/**
 * Nest a flat, oldest-first reply list under rootId by parentId. Levels are relative to the
 * root (stored depth is capped at 3, so it can't be used once a thread is continued).
 */
export function buildThread(rootId: string, items: Argument[], maxLevel: number = MAX_REPLY_DEPTH): ThreadNode[] {
  const byParent = new Map<string, Argument[]>();
  for (const a of items) {
    if (a.parentId === null || a.id === rootId) continue;
    const list = byParent.get(a.parentId);
    if (list) list.push(a);
    else byParent.set(a.parentId, [a]);
  }
  const seen = new Set<string>([rootId]);
  const build = (parentId: string, level: number): ThreadNode[] => {
    if (level > maxLevel) return [];
    const kids = (byParent.get(parentId) ?? []).filter((a) => !seen.has(a.id));
    for (const a of kids) seen.add(a.id);
    return kids.map((post) => ({ post, level, children: build(post.id, level + 1) }));
  };
  return build(rootId, 1);
}

export function countNodes(nodes: ThreadNode[]): number {
  return nodes.reduce((n, node) => n + 1 + countNodes(node.children), 0);
}
