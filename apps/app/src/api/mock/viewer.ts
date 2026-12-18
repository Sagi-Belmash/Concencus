import type { Argument, DebateDetail, RepliesPage } from '@consensus/shared';

let signedIn = true;

export function setMockViewerSignedIn(value: boolean): boolean {
  const changed = signedIn !== value;
  signedIn = value;
  return changed;
}

/** Fixtures are built for the demo user; a signed-out visitor must not see that user's stance. */
export function viewDebate(d: DebateDetail | null): DebateDetail | null {
  if (!d || signedIn) return d;
  return { ...d, myStance: null, nextMindChangeAt: null, isMine: false };
}

export function viewPost(p: Argument, myStance: DebateDetail['myStance']): Argument {
  if (!signedIn) return { ...p, viewer: { isMine: false, credited: false, markedHelpful: false } };
  // A post keeps the side it was written on; if the author is me and I now hold the other side, I switched.
  const switched = p.viewer.isMine && myStance !== null && p.authorSide !== myStance;
  return switched ? { ...p, authorChangedSide: true } : p;
}

export function viewReplies(page: RepliesPage | null, myStance: DebateDetail['myStance']): RepliesPage | null {
  if (!page) return null;
  return { ...page, parent: viewPost(page.parent, myStance), items: page.items.map((p) => viewPost(p, myStance)) };
}
