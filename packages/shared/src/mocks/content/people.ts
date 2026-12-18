/**
 * Demo content: single source for app mock fixtures AND the db seed.
 * IDs are stable, valid v4-format UUIDs so mocks and the seeded DB line up at Gate 2.
 */

/** Stable demo UUID: kind 1=user 2=debate 3=argument 4=crowd user. */
export const demoId = (kind: 1 | 2 | 3 | 4, n: number): string =>
  `00000000-0000-4000-800${kind}-${String(n).padStart(12, '0')}`;

export type ContentCategory = { id: number; slug: string; name: string };

export const CATEGORIES: ContentCategory[] = [
  { id: 1, slug: 'politics', name: 'Politics' },
  { id: 2, slug: 'tech', name: 'Tech' },
  { id: 3, slug: 'science', name: 'Science' },
  { id: 4, slug: 'sports', name: 'Sports' },
  { id: 5, slug: 'culture', name: 'Culture' },
  { id: 6, slug: 'food', name: 'Food' },
  { id: 7, slug: 'education', name: 'Education' },
  { id: 8, slug: 'lifestyle', name: 'Lifestyle' },
];

export type ContentUser = {
  key: string;
  id: string;
  authId: string;
  username: string;
  displayName: string;
  bio: string | null;
  role: 'user' | 'moderator' | 'admin';
  showVotes: boolean;
  deleted: boolean;
  createdDaysAgo: number;
};

const user = (
  n: number,
  key: string,
  username: string,
  displayName: string,
  bio: string | null,
  extra: Partial<Pick<ContentUser, 'role' | 'showVotes' | 'deleted' | 'createdDaysAgo'>> = {},
): ContentUser => ({
  key,
  id: demoId(1, n),
  authId: `seed_${key}`,
  username,
  displayName,
  bio,
  role: extra.role ?? 'user',
  showVotes: extra.showVotes ?? false,
  deleted: extra.deleted ?? false,
  createdDaysAgo: extra.createdDaysAgo ?? 30,
});

/** Named demo users. `maya` is the signed-in user in mock mode. */
export const USERS: ContentUser[] = [
  user(1, 'maya', 'maya_reads', 'Maya', 'Reads everything twice. Changes her mind on purpose.', {
    showVotes: true,
    role: 'admin',
  }),
  user(2, 'dan', 'dev_dan', 'Dan', 'Backend dev. Strong opinions, loosely held.'),
  user(3, 'noa', 'noa_k', 'Noa K.', 'Teacher. Ask me about homework.', { showVotes: true }),
  user(4, 'omer', 'omer_runs', 'Omer', 'Marathons and hot takes.'),
  user(5, 'lior', 'lior_thinks', 'Lior', null, { role: 'moderator' }),
  user(6, 'yael', 'yael_codes', 'Yael', 'Tabs. Fight me.'),
  user(7, 'amit', 'amit_eats', 'Amit', 'Food critic in training.'),
  user(8, 'ghost', 'gone_user', 'Gone', null, { deleted: true, createdDaysAgo: 60 }),
];

export const ME_KEY = 'maya';

/** Anonymous crowd voters so split bars have real-looking numbers. */
export const CROWD_SIZE = 80;
export const crowdUser = (i: number) => ({
  id: demoId(4, i + 1),
  authId: `seed_crowd_${i + 1}`,
  username: `voter_${String(i + 1).padStart(2, '0')}`,
  displayName: `Voter ${i + 1}`,
});

export const userByKey = (key: string): ContentUser => {
  const u = USERS.find((x) => x.key === key);
  if (!u) throw new Error(`Unknown demo user ${key}`);
  return u;
};
