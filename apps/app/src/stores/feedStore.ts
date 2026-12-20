import type { FeedSort } from '@consensus/shared';
import { create } from 'zustand';

type NavPick = 'trending' | 'new';

type FeedState = {
  sort: FeedSort;
  category: string | null;
  /** The sort row pressed last in the menu, so it can stay marked even though "Your feed" shows the same list. */
  navPick: NavPick | null;
  setSort: (sort: FeedSort) => void;
  setCategory: (category: string | null) => void;
  setNavPick: (pick: NavPick | null) => void;
};

export const useFeedStore = create<FeedState>((set) => ({
  sort: 'trending',
  category: null,
  navPick: null,
  setSort: (sort) => set({ sort }),
  setCategory: (category) => set({ category, navPick: null }),
  setNavPick: (navPick) => set({ navPick }),
}));
