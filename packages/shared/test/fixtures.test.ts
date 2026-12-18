import { describe, expect, it } from 'vitest';
import {
  adminActionsPageSchema,
  adminReportsPageSchema,
  argumentsPageSchema,
  categoriesResponseSchema,
  debateDetailSchema,
  exportSchema,
  feedPageSchema,
  meSchema,
  publicProfileSchema,
  repliesPageSchema,
  similarResponseSchema,
} from '../src';
import {
  content,
  mockAdminActions,
  mockAdminReports,
  mockArguments,
  mockCategories,
  mockDebate,
  mockExport,
  mockFeed,
  mockMe,
  mockProfile,
  mockReplies,
  mockSimilar,
} from '../src/mocks';

describe('mock fixtures match the contract', () => {
  it('feed, every sort and a category', () => {
    for (const sort of ['trending', 'new', 'top'] as const) feedPageSchema.parse(mockFeed(sort));
    expect(mockFeed('new', 'food').items.length).toBeGreaterThan(0);
  });

  it('every debate detail (signed in and out), arguments and replies', () => {
    for (const d of content.DEBATES) {
      debateDetailSchema.parse(mockDebate(d.id));
      debateDetailSchema.parse(mockDebate(d.id, null));
      for (const side of ['A', 'B'] as const)
        for (const sort of ['top', 'new', 'persuasive'] as const)
          argumentsPageSchema.parse(mockArguments(d.id, side, sort));
    }
    for (const p of content.POSTS) repliesPageSchema.parse(mockReplies(p.id));
  });

  it('me, profiles, categories, similar, admin, export', () => {
    meSchema.parse(mockMe());
    for (const u of content.USERS.filter((x) => !x.deleted)) publicProfileSchema.parse(mockProfile(u.username));
    categoriesResponseSchema.parse(mockCategories());
    similarResponseSchema.parse(mockSimilar('Is remote work better than the office?'));
    adminReportsPageSchema.parse(mockAdminReports());
    adminActionsPageSchema.parse(mockAdminActions());
    exportSchema.parse(mockExport());
  });
});

describe('demo content is consistent', () => {
  it('closed debate has a result card', () => {
    const closed = mockDebate(content.debateByN(10).id)!;
    expect(closed.status).toBe('closed');
    expect(closed.result?.winner).toBe('B');
    expect(closed.result?.mostPersuasive).not.toBeNull();
  });

  it('a switcher shows the "changed their mind" badge on old posts', () => {
    const dan = mockArguments(content.debateByN(1).id, 'B').items.find((a) => a.author.username === 'dev_dan')!;
    expect(dan.authorChangedSide).toBe(true);
  });

  it('deleted user renders as Deleted user', () => {
    const ghost = mockArguments(content.debateByN(1).id, 'B').items.find((a) => a.author.id === null)!;
    expect(ghost.author.displayName).toBe('Deleted user');
  });

  it('demo user has a debate to vote on and one to change mind on', () => {
    expect(mockDebate(content.debateByN(3).id)!.myStance).toBeNull();
    expect(mockDebate(content.debateByN(2).id)!.myStance).toBe('B');
  });

  it('crowd is large enough for every split and for every credited mind change', () => {
    for (const d of content.DEBATES) {
      expect(d.crowd.a + d.crowd.b).toBeLessThanOrEqual(content.CROWD_SIZE);
      for (const side of ['A', 'B'] as const) {
        const persuaded = content.POSTS.filter((p) => p.debate === d.n && p.side === side).reduce(
          (s, p) => s + p.persuaded,
          0,
        );
        const crowd = side === 'A' ? d.crowd.a : d.crowd.b;
        expect(persuaded).toBeLessThanOrEqual(crowd + 1);
      }
    }
  });

  it('every post author holds a stance and replies stay in their debate', () => {
    for (const p of content.POSTS) {
      expect(content.stanceOf(p.author, p.debate)).not.toBeNull();
      if (p.parent !== null) expect(content.postByN(p.parent).debate).toBe(p.debate);
    }
  });
});
