import type { Side } from '../../constants';
import { demoId } from './people';

export type ContentPost = {
  n: number;
  id: string;
  debate: number; // debate n
  author: string; // user key
  side: Side; // author_side at posting time
  parent: number | null; // post n; null = top-level argument
  hoursAgo: number;
  /** Crowd users who marked it helpful. */
  helpful: number;
  /** Mind changes crediting it (named switchers + crowd). */
  persuaded: number;
  body: string;
};

const p = (
  n: number, debate: number, author: string, side: Side, hoursAgo: number,
  helpful: number, persuaded: number, body: string, parent: number | null = null,
): ContentPost => ({ n, id: demoId(3, n), debate, author, side, parent, hoursAgo, helpful, persuaded, body });

export const POSTS: ContentPost[] = [
  // ── 1 · Remote work (demo debate) ───────────────────────────────
  p(1, 1, 'maya', 'A', 19, 24, 4, 'I got back 90 minutes a day of commuting. That is 15 extra days a year of my life. No office perk beats that.'),
  p(2, 1, 'yael', 'A', 18, 15, 2, 'Deep work happens at home. The office is where my calendar gets shredded into 25-minute pieces.'),
  p(3, 1, 'amit', 'A', 12, 6, 0, 'Remote lets companies hire the best person, not the best person within 30 km. See https://example.com/remote-hiring-study'),
  p(4, 1, 'omer', 'A', 4, 2, 0, 'My team ships more since we went remote. Fewer meetings, more writing things down.'),
  p(5, 1, 'dan', 'B', 18, 21, 3, 'Juniors learn by overhearing. On Slack nobody overhears anything. Remote quietly kills mentoring.'),
  p(6, 1, 'noa', 'B', 16, 11, 1, 'Loneliness is real. Half my friends who went fully remote say they feel cut off.'),
  p(7, 1, 'lior', 'B', 9, 5, 0, 'Trust is built in hallways and over lunch, not in video calls with cameras off.'),
  p(8, 1, 'ghost', 'B', 7, 3, 0, 'Home is for home. I want a place to leave work behind.'),
  p(9, 1, 'dan', 'B', 17, 4, 0, 'Mentoring can be scheduled, sure, but nobody schedules the 30-second "hey, quick question".', 1),
  p(10, 1, 'maya', 'A', 16, 3, 1, 'Then make "quick questions" a team norm on chat. We did, and juniors ask more than before.', 9),
  p(11, 1, 'dan', 'B', 15, 2, 0, 'Fair. That actually works if seniors answer fast. Most don’t.', 10),
  p(12, 1, 'yael', 'A', 14, 1, 0, 'Seniors not answering is a culture problem, not a remote problem.', 11),
  p(13, 1, 'omer', 'A', 10, 2, 0, 'Loneliness is real, but coworking spaces and meetups fix it better than a forced commute.', 6),

  // ── 2 · Pineapple pizza ─────────────────────────────────────────
  p(20, 2, 'amit', 'A', 49, 18, 3, 'Sweet and salty is the oldest trick in cooking. Ham and pineapple is just prosciutto and melon on bread.'),
  p(21, 2, 'yael', 'A', 40, 7, 1, 'Pizza started as a cheap way to use what you had. Gatekeeping toppings is anti-pizza.'),
  p(22, 2, 'omer', 'A', 20, 3, 0, 'Try it with jalapeño. Then come back and vote again (you can’t, but you’ll want to).'),
  p(23, 2, 'noa', 'B', 48, 22, 2, 'Pineapple releases water while baking and the crust goes soggy. It is a texture problem, not a taste one.'),
  p(24, 2, 'lior', 'B', 30, 9, 1, 'Fruit on pizza is dessert pretending to be dinner.'),
  p(25, 2, 'dan', 'B', 10, 4, 0, 'Italians are unanimous. Respect the inventors.'),
  p(26, 2, 'amit', 'A', 45, 5, 0, 'Pre-roast the pineapple. Soggy crust solved.', 23),
  p(27, 2, 'noa', 'B', 44, 3, 0, 'If a topping needs pre-processing to work, maybe it doesn’t belong.', 26),

  // ── 3 · AI art prizes ───────────────────────────────────────────
  p(30, 3, 'dan', 'A', 7, 9, 1, 'Photography was called "not art" too. Judge the image, not the tool.'),
  p(31, 3, 'yael', 'A', 5, 4, 0, 'Prompting, curating and editing hundreds of outputs is a skill. It just isn’t brushwork.'),
  p(32, 3, 'noa', 'B', 7, 12, 2, 'A prize rewards human effort and intent. Make a separate AI category; don’t merge them.'),
  p(33, 3, 'lior', 'B', 6, 6, 0, 'Many models were trained on artists’ work without consent. Awarding them prizes rubs salt in that.'),

  // ── 4–9, 11–15 · one or two per side ────────────────────────────
  p(40, 4, 'amit', 'A', 60, 8, 1, 'Bread wrapped around a filling you eat by hand. By any definition that is a sandwich.'),
  p(41, 4, 'omer', 'B', 55, 10, 1, 'Nobody has ever ordered "a sandwich" and been happy to get a hot dog.'),
  p(42, 5, 'noa', 'A', 28, 14, 2, 'Research shows almost no benefit from homework before age 11, and real costs to family time and sleep.'),
  p(43, 5, 'dan', 'B', 25, 6, 0, 'Ten minutes of reading a night builds habits that pay off for life.'),
  p(44, 6, 'omer', 'A', 14, 5, 1, 'Starship-class rockets cut cost per kilo by 10x. Mars missions stop being a budget question.'),
  p(45, 6, 'lior', 'B', 13, 7, 1, 'Landing people is easy compared to getting them back alive. Life support alone needs a decade of testing.'),
  p(46, 7, 'omer', 'A', 4, 6, 0, 'Celebrating a goal now means waiting three minutes to see if you are allowed to.'),
  p(47, 7, 'dan', 'B', 3, 4, 1, 'Fewer wrong calls decide titles. A slow right call beats a fast wrong one.'),
  p(48, 8, 'noa', 'A', 85, 9, 0, 'A book gives you the inside of a character’s head. A film can only show the outside.'),
  p(49, 8, 'yael', 'B', 80, 11, 2, 'The Godfather, Jaws, Fight Club. Directors improve books all the time.'),
  p(50, 9, 'lior', 'A', 38, 7, 1, 'When everyone votes, politicians must speak to everyone, not just their base.'),
  p(51, 9, 'maya', 'B', 36, 9, 1, 'Forcing people to vote doesn’t make them informed. It adds noise, not signal.'),
  p(52, 11, 'lior', 'A', 11, 6, 1, 'Shops in car-free zones in Ghent saw foot traffic go up, not down.'),
  p(53, 11, 'amit', 'B', 10, 5, 0, 'Car bans hurt people with disabilities and trades who carry tools.'),
  p(54, 12, 'amit', 'A', 2, 2, 0, 'A liquid base with solid ingredients served in a bowl. That is soup.'),
  p(55, 12, 'dan', 'B', 2, 3, 0, 'Soup is cooked. Cereal is assembled. Case closed.'),
  p(56, 13, 'dan', 'A', 24, 5, 1, 'Coding teaches logic the way music teaches rhythm. Earlier is easier.'),
  p(57, 13, 'noa', 'B', 22, 6, 0, 'Six-year-olds need to move, play and read. Screens can wait.'),
  p(58, 14, 'maya', 'A', 58, 10, 1, 'Every trial so far kept output flat and cut burnout. That’s the whole case.'),
  p(59, 14, 'omer', 'B', 50, 7, 1, 'Nurses, drivers and shop staff can’t compress five days into four.'),
  p(60, 15, 'omer', 'A', 1, 1, 0, 'France decarbonised its grid in 15 years with nuclear. No one has done it faster.'),

  // ── 10 · Tabs vs spaces (closed) ────────────────────────────────
  p(70, 10, 'yael', 'A', 24 * 8, 12, 2, 'Tabs let every reader pick their own indent width. That is accessibility.'),
  p(71, 10, 'dan', 'B', 24 * 8, 16, 3, 'Spaces look the same everywhere: editor, diff, browser. Consistency wins.'),
  p(72, 10, 'omer', 'B', 24 * 7, 4, 0, 'Every major style guide picked spaces. The market has spoken.'),
];

/**
 * Named users who changed their mind. The post they credit already counts them
 * in its `persuaded` total. Their earlier posts keep their old side
 * → "author later changed their mind".
 */
export const SWITCHES: { user: string; debate: number; credited: number; hoursAgo: number; note: string | null }[] = [
  { user: 'dan', debate: 1, credited: 10, hoursAgo: 14, note: 'The chat-norms point got me.' },
];

/**
 * Stances for named users who did not post in that debate.
 * maya: has a stance in 2 (B, can mind-change), none in 3 (demo: vote there).
 */
export const EXTRA_STANCES: { user: string; debate: number; side: Side }[] = [
  { user: 'maya', debate: 2, side: 'B' },
  { user: 'maya', debate: 5, side: 'A' },
  { user: 'maya', debate: 10, side: 'B' },
  { user: 'noa', debate: 14, side: 'A' },
];

export const postByN = (n: number): ContentPost => {
  const x = POSTS.find((y) => y.n === n);
  if (!x) throw new Error(`Unknown demo post ${n}`);
  return x;
};
