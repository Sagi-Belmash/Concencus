import type { FeedSort } from '@consensus/shared';
import { create } from 'zustand';

type FeedState = {
  sort: FeedSort;
  category: string | null;
  setSort: (sort: FeedSort) => void;
  setCategory: (category: string | null) => void;
};

export const useFeedStore = create<FeedState>((set) => ({
  sort: 'trending',
  category: null,
  setSort: (sort) => set({ sort }),
  setCategory: (category) => set({ category }),
}));
