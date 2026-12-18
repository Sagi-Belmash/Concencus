import type { FeedSort } from '@consensus/shared';
import { create } from 'zustand';

type FeedState = {
  sort: FeedSort;
  category: string | null;
  /** Normalised hashtag (no `#`). Combines with category. */
  tag: string | null;
  setSort: (sort: FeedSort) => void;
  setCategory: (category: string | null) => void;
  setTag: (tag: string | null) => void;
  /** Tapping a tag on a card or debate shows every debate with it, across categories. */
  showTag: (tag: string) => void;
};

export const useFeedStore = create<FeedState>((set) => ({
  sort: 'trending',
  category: null,
  tag: null,
  setSort: (sort) => set({ sort }),
  setCategory: (category) => set({ category }),
  setTag: (tag) => set({ tag }),
  showTag: (tag) => set({ tag, category: null }),
}));
