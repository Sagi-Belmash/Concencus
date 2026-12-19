import { demoId } from './people';

/** Demo hashtags per debate (normalised, sorted). The seed inserts the same ones. */
const TAGS_BY_N: Record<number, string[]> = {
  1: ['remote', 'work'],
  2: ['cooking', 'pineapple', 'pizza'],
  3: ['ai', 'art'],
  4: ['cooking', 'sandwich'],
  5: ['kids', 'school'],
  6: ['mars', 'space'],
  7: ['football', 'var'],
  8: ['books', 'movies'],
  9: ['democracy', 'elections'],
  10: ['coding'],
  11: ['cars', 'cities'],
  12: ['cooking', 'soup'],
  13: ['coding', 'kids', 'school'],
  14: ['4-day-week', 'work'],
  15: ['climate', 'energy', 'nuclear'],
};

export type ContentDebate = {
  n: number;
  id: string;
  author: string; // user key
  categoryId: number;
  title: string;
  description: string;
  sideALabel: string;
  sideBLabel: string;
  createdHoursAgo: number;
  /** null = never ends. Negative = already ended (closed debate). */
  endsInHours: number | null;
  /** Anonymous crowd stances (final sides) on top of named users' stances. */
  crowd: { a: number; b: number };
  /** Hashtags (normalised, sorted by name). */
  tags: string[];
};

const d = (
  n: number,
  author: string,
  categoryId: number,
  title: string,
  description: string,
  sideALabel: string,
  sideBLabel: string,
  createdHoursAgo: number,
  crowd: { a: number; b: number },
  endsInHours: number | null = null,
): ContentDebate => ({
  n,
  id: demoId(2, n),
  author,
  categoryId,
  title,
  description,
  sideALabel,
  sideBLabel,
  createdHoursAgo,
  endsInHours,
  crowd,
  tags: TAGS_BY_N[n] ?? [],
});

export const DEBATES: ContentDebate[] = [
  d(1, 'maya', 8, 'Is remote work better than working from the office?',
    'Three years after the big shift, companies are calling people back. Who is right?',
    'Remote wins', 'Office wins', 20, { a: 34, b: 26 }, 24 * 7),
  d(2, 'amit', 6, 'Does pineapple belong on pizza?',
    'The most important question of our time.', 'Yes, it belongs', 'No, never', 50, { a: 22, b: 31 }),
  d(3, 'dan', 2, 'Should AI-generated art be allowed to win art prizes?',
    'An AI image won a state fair in 2022. Since then the question keeps coming back.',
    'Yes, judge the work', 'No, art needs a human', 8, { a: 12, b: 19 }, 24 * 3),
  d(4, 'amit', 6, 'Is a hot dog a sandwich?',
    'Bread, filling, handheld. Or is it?', "It's a sandwich", "It's its own thing", 70, { a: 14, b: 18 }),
  d(5, 'noa', 7, 'Should homework be banned in primary school?',
    'Kids spend 6 hours at school. Should the evenings be free?', 'Ban it', 'Keep it', 30, { a: 17, b: 11 }),
  d(6, 'omer', 3, 'Will humans walk on Mars before 2035?',
    'Rockets are getting cheaper fast. Is 2035 realistic?', 'Yes, before 2035', 'No, later', 15, { a: 9, b: 15 }),
  d(7, 'omer', 4, 'Should VAR be scrapped from football?',
    'Video review was meant to end controversy. Did it just move it?', 'Scrap it', 'Keep it', 5, { a: 11, b: 8 }, 24),
  d(8, 'noa', 5, 'Is the book always better than the movie?',
    'Name one movie that beat its book.', 'The book wins', 'The movie can win', 90, { a: 20, b: 13 }),
  d(9, 'lior', 1, 'Should voting in national elections be mandatory?',
    'Australia does it. Turnout there is above 90%.', 'Make it mandatory', 'Keep it optional', 40, { a: 10, b: 16 }),
  d(10, 'yael', 2, 'Tabs or spaces?',
    'The oldest war in software. This one is closed — see who won.', 'Tabs', 'Spaces', 24 * 9, { a: 18, b: 23 }, -24),
  d(11, 'lior', 1, 'Should cities ban private cars from downtown?',
    'Oslo and Ghent did it. Shops survived. Or did they?', 'Ban them', 'Keep cars', 12, { a: 13, b: 12 }),
  d(12, 'amit', 6, 'Is cereal a soup?',
    'Liquid, solids, a bowl and a spoon.', "Yes, it's soup", "No, it's not", 3, { a: 4, b: 7 }),
  d(13, 'dan', 7, 'Should schools teach coding from age 6?',
    'Reading, writing, arithmetic… and Python?', 'Yes, start early', 'Not that early', 26, { a: 12, b: 10 }),
  d(14, 'maya', 8, 'Is a 4-day work week realistic for most jobs?',
    'Trials in the UK and Iceland looked good. Can it scale?', 'Yes, now', 'Not yet', 60, { a: 16, b: 14 }, 24 * 30),
  d(15, 'omer', 3, 'Is nuclear power the answer to climate change?',
    'Zero-carbon baseload vs. cost, waste and build times.', 'Yes, go nuclear', 'No, renewables only', 1, { a: 3, b: 2 }),
];

export const debateByN = (n: number): ContentDebate => {
  const x = DEBATES.find((y) => y.n === n);
  if (!x) throw new Error(`Unknown demo debate ${n}`);
  return x;
};
