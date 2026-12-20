import type { DebateSummary } from '@consensus/shared';
import { useRouter } from 'expo-router';
import Head from 'expo-router/head';
import { FlatList, RefreshControl, View } from 'react-native';
import { errorText } from '../../src/api/errors';
import { TagChip } from '../../src/components/TagChip';
import { DebateRow } from '../../src/features/feed/DebateRow';
import { FeaturedCard } from '../../src/features/feed/FeaturedCard';
import { FeedRail } from '../../src/features/feed/FeedRail';
import { FeedTabs } from '../../src/features/feed/FeedTabs';
import { SortButton } from '../../src/features/feed/SortButton';
import { useCategories } from '../../src/hooks/useCategories';
import { useFeed } from '../../src/hooks/useFeed';
import { useMyStances } from '../../src/hooks/useMyStances';
import { hashtag } from '../../src/lib/hashtag';
import { useFeedStore } from '../../src/stores/feedStore';
import { EmptyState } from '../../src/ui/EmptyState';
import { FeedSkeleton } from '../../src/ui/Feedback';
import { Txt } from '../../src/ui/Txt';

const SORT_NAME = { trending: 'your feed', new: 'New', top: 'Top' } as const;

/** The feed: tabs, the featured debate with the boxes beside it, then every other debate. */
export default function FeedScreen() {
  const router = useRouter();
  const sort = useFeedStore((state) => state.sort);
  const category = useFeedStore((state) => state.category);
  // A hashtag tapped on a card or a debate narrows the feed on top of the tab.
  const tag = useFeedStore((state) => state.tag);
  const setTag = useFeedStore((state) => state.setTag);
  const showTag = useFeedStore((state) => state.showTag);
  const categories = useCategories().data ?? [];
  const feed = useFeed(sort, category, tag);
  const stances = useMyStances();
  const items = feed.data?.pages.flatMap((page) => page.items) ?? [];
  // The first debate of the feed is the featured one; the list carries the rest.
  const featured = items[0] ?? null;
  const rows = items.slice(1);
  const open = (debate: DebateSummary) => router.push(`/d/${debate.id}`);

  const tab = categories.find((c) => c.slug === category);
  const empty = feed.isPending ? (
    <FeedSkeleton rows={3} />
  ) : feed.isError ? (
    <EmptyState title="Couldn't load debates" body={errorText(feed.error)} actionLabel="Try again" onAction={() => void feed.refetch()} />
  ) : tag ? (
    <EmptyState
      title={`No debates tagged ${hashtag(tag)}`}
      body="Try another hashtag or discussion."
      actionLabel={`Clear ${hashtag(tag)}`}
      onAction={() => setTag(null)}
    />
  ) : (
    <EmptyState
      title={tab ? `Nothing open in ${hashtag(tab.name)} yet` : `Nothing open in ${SORT_NAME[sort]} yet`}
      body="Start one, or look at another tab."
      actionLabel="Start a debate"
      onAction={() => router.push('/new')}
    />
  );

  return (
    <View className="flex-1">
      <Head>
        <title>Consensus</title>
      </Head>
      <FlatList
        data={rows}
        keyExtractor={(debate) => debate.id}
        renderItem={({ item }) => <DebateRow debate={item} stance={stances[item.id] ?? null} onTagPress={showTag} />}
        ListHeaderComponent={
          <View>
            <FeedTabs categories={categories} />
            {tag ? (
              <View className="-mt-2 mb-5 flex-row flex-wrap items-center gap-2">
                <Txt size={13} tone="ink3">
                  Tagged
                </Txt>
                <TagChip tag={tag} size="md" onRemove={() => setTag(null)} />
              </View>
            ) : null}
            {featured ? (
              <View className="mb-[34px]">
                <Txt size={18} weight="semibold" tone="ink" className="mb-[14px] tracking-[-0.01em]">
                  Featured today
                </Txt>
                <View className="flex-row flex-wrap items-stretch gap-5">
                  <FeaturedCard debate={featured} stance={stances[featured.id] ?? null} onOpen={() => open(featured)} onTagPress={showTag} />
                  <FeedRail onOpen={open} />
                </View>
              </View>
            ) : null}
            {rows.length > 0 ? (
              <View className="flex-row items-center gap-3">
                <Txt size={18} weight="semibold" tone="ink" className="tracking-[-0.01em]">
                  All debates
                </Txt>
                <View className="flex-1" />
                <SortButton />
              </View>
            ) : null}
          </View>
        }
        // One debate in the feed is the featured card alone, not an empty list.
        ListEmptyComponent={featured ? undefined : empty}
        ItemSeparatorComponent={() => <View className="h-3" />}
        contentContainerClassName="mx-auto w-full max-w-page px-5 pb-16 pt-5"
        onEndReached={() => {
          if (feed.hasNextPage && !feed.isFetchingNextPage) void feed.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={feed.isRefetching && !feed.isFetchingNextPage} onRefresh={() => void feed.refetch()} />}
      />
    </View>
  );
}
