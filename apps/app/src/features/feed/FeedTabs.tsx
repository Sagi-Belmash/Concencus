import type { Category } from '@consensus/shared';
import { hashtag } from '../../lib/hashtag';
import { useFeedStore } from '../../stores/feedStore';
import { UnderlineTabs, type TabItem } from '../../ui/Tabs';

type FeedTab = 'feed' | 'new' | 'top' | `cat:${string}`;

/** The tabs over the feed: its three sorts, a rule, then the discussions. */
export function FeedTabs({ categories }: { categories: Category[] }) {
  const { sort, category, setSort, setCategory, setNavPick } = useFeedStore();
  const active: FeedTab = category ? `cat:${category}` : sort === 'new' || sort === 'top' ? sort : 'feed';
  const tabs: TabItem<FeedTab>[] = [
    { key: 'feed', label: 'Your feed' },
    { key: 'new', label: 'New' },
    { key: 'top', label: 'Top' },
    ...categories.map((c) => ({ key: `cat:${c.slug}` as const, label: hashtag(c.name) })),
  ];

  const pick = (key: FeedTab) => {
    if (key !== 'feed' && key !== 'new' && key !== 'top') return setCategory(key.slice(4));
    // Leaving a discussion also clears the row the menu had marked.
    setCategory(null);
    setNavPick(key === 'new' ? 'new' : null);
    setSort(key === 'feed' ? 'trending' : key);
  };

  return <UnderlineTabs tabs={tabs} value={active} onChange={pick} label="Filter the feed" breakAfter="top" className="mb-5" />;
}
