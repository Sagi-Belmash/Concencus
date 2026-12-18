import { describe, expect, it } from 'vitest';
import {
  AppError,
  ERROR_CODES,
  ERROR_HTTP_STATUS,
  argumentScore,
  broadcastArgumentSchema,
  computeBadges,
  createDebateBodySchema,
  createDebateFieldsSchema,
  hotScore,
  mindChangeBodySchema,
  patchDebateBodySchema,
  winnerOf,
} from '../src';

const now = new Date('2026-12-18T12:00:00Z');
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000);

describe('argumentScore', () => {
  it('matches the §2.14 formula', () => {
    const s = argumentScore({ helpfulCount: 3, persuadedCount: 1, createdAt: hoursAgo(2) }, now);
    expect(s).toBeCloseTo(8 / Math.pow(4, 1.5));
  });
  it('a persuasion is worth 5 helpfuls', () => {
    const a = argumentScore({ helpfulCount: 5, persuadedCount: 0, createdAt: hoursAgo(1) }, now);
    const b = argumentScore({ helpfulCount: 0, persuadedCount: 1, createdAt: hoursAgo(1) }, now);
    expect(a).toBeCloseTo(b);
  });
  it('decays with age', () => {
    const fresh = argumentScore({ helpfulCount: 10, persuadedCount: 0, createdAt: hoursAgo(1) }, now);
    const old = argumentScore({ helpfulCount: 10, persuadedCount: 0, createdAt: hoursAgo(48) }, now);
    expect(fresh).toBeGreaterThan(old);
  });
});

describe('hotScore', () => {
  it('matches the §2.15 formula', () => {
    const s = hotScore(
      { votesA: 10, votesB: 5, changesToA: 1, changesToB: 1, argumentCount: 4, createdAt: hoursAgo(7) },
      now,
    );
    expect(s).toBeCloseTo((15 + 6 + 4) / Math.pow(9, 1.5));
  });
});

describe('badges', () => {
  it('thresholds', () => {
    expect(computeBadges({ mindsChanged: 0, persuadedCount: 4, maxDebateVotes: 49 })).toEqual([]);
    expect(computeBadges({ mindsChanged: 1, persuadedCount: 5, maxDebateVotes: 50 })).toEqual([
      'open_mind',
      'persuader',
      'debate_starter',
    ]);
  });
});

describe('misc', () => {
  it('winnerOf', () => {
    expect(winnerOf(3, 2)).toBe('A');
    expect(winnerOf(2, 3)).toBe('B');
    expect(winnerOf(2, 2)).toBe('tie');
  });
  it('every error code has an HTTP status and AppError carries it', () => {
    for (const code of ERROR_CODES) expect(ERROR_HTTP_STATUS[code]).toBeGreaterThanOrEqual(400);
    expect(new AppError('COOLDOWN_ACTIVE').status).toBe(429);
    expect(new AppError('INTERNAL').status).toBe(500);
  });
  it('mind-change note: blank becomes undefined', () => {
    const id = '00000000-0000-4000-8003-000000000001';
    expect(mindChangeBodySchema.parse({ creditedArgumentId: id, note: '  ' }).note).toBeUndefined();
    expect(mindChangeBodySchema.parse({ creditedArgumentId: id, note: ' ok ' }).note).toBe('ok');
  });
  it('patch debate: needs a key, labels must differ', () => {
    expect(patchDebateBodySchema.safeParse({}).success).toBe(false);
    expect(patchDebateBodySchema.safeParse({ sideALabel: 'Yes', sideBLabel: 'yes' }).success).toBe(false);
    expect(patchDebateBodySchema.safeParse({ title: 'New title' }).success).toBe(true);
  });
  it('create debate fields schema supports pick()', () => {
    expect(createDebateFieldsSchema.pick({ title: true }).safeParse({ title: 'Hi there' }).success).toBe(true);
  });
  it('argument.created carries no viewer flags', () => {
    const shape = broadcastArgumentSchema.shape as Record<string, unknown>;
    expect('viewer' in shape).toBe(false);
  });
  it('create debate rejects equal side labels and unknown keys', () => {
    const base = { title: 'Tabs or spaces?', sideALabel: 'Tabs', sideBLabel: 'tabs', categoryId: 2 };
    expect(createDebateBodySchema.safeParse(base).success).toBe(false);
    expect(createDebateBodySchema.safeParse({ ...base, sideBLabel: 'Spaces', votesA: 9 }).success).toBe(false);
    expect(createDebateBodySchema.parse({ ...base, sideBLabel: 'Spaces' }).endsIn).toBe('none');
  });
});
