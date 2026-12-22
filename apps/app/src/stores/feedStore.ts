import type { FeedSort } from '@consensus/shared';
import { create } from 'zustand';

type NavPick = 'trending' | 'new';

type FeedState = {
  sort: FeedSort;
  category: string | null;
  /** The sort row pressed last in the menu, so it can stay marked even though "Your feed" shows the same list. */
  navPick: NavPick | null;
  /** Normalised hashtag (no `#`). Combines with category. */
  tag: string | null;
  setSort: (sort: FeedSort) => void;
  /** A sort picked on the feed page itself. It also says which menu row, if any, that leaves marked. */
  pickSort: (sort: FeedSort) => void;
  setCategory: (category: string | null) => void;
  setNavPick: (pick: NavPick | null) => void;
  setTag: (tag: string | null) => void;
  /** Tapping a tag on a card or debate shows every debate with it, across categories. */
  showTag: (tag: string) => void;
};

export const useFeedStore = create<FeedState>((set) => ({
  sort: 'trending',
  category: null,
  navPick: null,
  tag: null,
  setSort: (sort) => set({ sort }),
  pickSort: (sort) => set({ sort, navPick: sort === 'new' ? 'new' : null }),
  setCategory: (category) => set({ category, navPick: null }),
  setNavPick: (navPick) => set({ navPick }),
  setTag: (tag) => set({ tag }),
  showTag: (tag) => set({ tag, category: null }),
}));
