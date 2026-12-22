import { describe, expect, it } from 'vitest';
import { useFeedStore } from './feedStore';

describe('feed store', () => {
  it('a sort picked on the feed page says which menu row it leaves marked', () => {
    useFeedStore.getState().setNavPick('trending');
    useFeedStore.getState().pickSort('top');
    expect(useFeedStore.getState()).toMatchObject({ sort: 'top', navPick: null });

    useFeedStore.getState().pickSort('new');
    expect(useFeedStore.getState()).toMatchObject({ sort: 'new', navPick: 'new' });

    useFeedStore.getState().pickSort('trending');
    expect(useFeedStore.getState()).toMatchObject({ sort: 'trending', navPick: null });
  });

  it('a sort set by the menu itself leaves the menu row alone', () => {
    useFeedStore.getState().setNavPick('trending');
    useFeedStore.getState().setSort('trending');
    expect(useFeedStore.getState()).toMatchObject({ sort: 'trending', navPick: 'trending' });
  });
});
