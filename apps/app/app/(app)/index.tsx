import type { DebateSummary } from '@consensus/shared';
import { useRouter } from 'expo-router';
import Head from 'expo-router/head';
import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { errorText } from '../../src/api/errors';
import { TagChip } from '../../src/components/TagChip';
import { DebateRow } from '../../src/features/feed/DebateRow';
import { FeaturedCard } from '../../src/features/feed/FeaturedCard';
import { FeedRail } from '../../src/features/feed/FeedRail';
import { FeedTabs } from '../../src/features/feed/FeedTabs';
import { SortButton } from '../../src/features/feed/SortButton';
import type { FeedConfirm } from '../../src/features/feed/useFeedVote';
import { VoteConfirm } from '../../src/features/debate/VoteConfirm';
import { useCategories } from '../../src/hooks/useCategories';
import { useFeed } from '../../src/hooks/useFeed';
import { useMyStances } from '../../src/hooks/useMyStances';
import { hashtag } from '../../src/lib/hashtag';
import { useFeedStore } from '../../src/stores/feedStore';
import { EmptyState } from '../../src/ui/EmptyState';
import { FeedSkeleton } from '../../src/ui/Feedback';
import { PageTitle } from '../../src/ui/PageTitle';
import { Txt } from '../../src/ui/Txt';
import { useBreakpoints } from '../../src/ui/useBreakpoints';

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
  const { wide } = useBreakpoints();
  const items = feed.data?.pages.flatMap((page) => page.items) ?? [];
  // The first debate of the feed is the featured one; the list carries the rest.
  const featured = items[0] ?? null;
  const rows = items.slice(1);
  const open = (debate: DebateSummary) => router.push(`/d/${debate.id}`);
  // One confirm sheet for the page: every row and the featured card ask it.
  const [confirm, setConfirm] = useState<FeedConfirm | null>(null);

  const tab = categories.find((c) => c.slug === category);
  // The empty card sits with the tabs, above the heading that is always there.
  const body = feed.isPending ? (
    <FeedSkeleton rows={3} />
  ) : feed.isError ? (
    <EmptyState title="Couldn't load debates" body={errorText(feed.error)} actionLabel="Try again" onAction={() => void feed.refetch()} />
  ) : items.length === 0 ? (
    tag ? (
      <EmptyState
        title={`No debates tagged ${hashtag(tag)}`}
        body="Try another hashtag or discussion."
        actionLabel={`Clear ${hashtag(tag)}`}
        onAction={() => setTag(null)}
      />
    ) : (
      <EmptyState
        title={tab ? `Nothing open in ${hashtag(tab.name)} yet` : 'Nothing open in this tab yet'}
        body="Start one, or look at another tab."
        actionLabel="Start a debate"
        onAction={() => router.push('/new')}
      />
    )
  ) : null;

  const rail = <FeedRail onOpen={open} />;

  return (
    <View className="flex-1">
      <Head>
        <title>Consensus</title>
      </Head>
      <FlatList
        data={rows}
        keyExtractor={(debate) => debate.id}
        renderItem={({ item }) => (
          <DebateRow debate={item} stance={stances[item.id] ?? null} onTagPress={showTag} askVote={setConfirm} />
        )}
        ListHeaderComponent={
          <View>
            <PageTitle>Your feed</PageTitle>
            <FeedTabs categories={categories} />
            {tag ? (
              <View className="-mt-2 mb-5 flex-row flex-wrap items-center gap-2">
                <Txt size={13} tone="ink3">
                  Tagged
                </Txt>
                <TagChip tag={tag} size="md" onRemove={() => setTag(null)} />
              </View>
            ) : null}
            {body ? <View className="mb-5">{body}</View> : null}
            {featured ? (
              <View>
                <Txt size={18} weight="semibold" tone="ink" heading={2} className="mb-[14px] tracking-[-0.01em]">
                  Featured today
                </Txt>
                {wide ? (
                  <View className="flex-row flex-wrap items-stretch gap-5">
                    <FeaturedCard
                      debate={featured}
                      stance={stances[featured.id] ?? null}
                      onOpen={() => open(featured)}
                      onTagPress={showTag}
                      askVote={setConfirm}
                    />
                    {rail}
                  </View>
                ) : (
                  <FeaturedCard
                    debate={featured}
                    stance={stances[featured.id] ?? null}
                    onOpen={() => open(featured)}
                    onTagPress={showTag}
                    askVote={setConfirm}
                  />
                )}
              </View>
            ) : null}
            {/* 34px of air above the heading, 14px below it. With nothing to sort, there is no heading either. */}
            {rows.length > 0 ? (
              <View className="mb-[14px] mt-[34px] flex-row items-center gap-3">
                <Txt size={18} weight="semibold" tone="ink" heading={2} className="tracking-[-0.01em]">
                  All debates
                </Txt>
                <View className="flex-1" />
                <SortButton />
              </View>
            ) : null}
          </View>
        }
        // On a narrow screen the rail reads better after the debates than beside the hero.
        ListFooterComponent={!wide && featured && rows.length > 0 ? <View className="mt-3">{rail}</View> : undefined}
        ItemSeparatorComponent={() => <View className="h-3" />}
        contentContainerClassName="mx-auto w-full max-w-shell px-5 pb-16 pt-5"
        onEndReached={() => {
          if (feed.hasNextPage && !feed.isFetchingNextPage) void feed.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={feed.isRefetching && !feed.isFetchingNextPage} onRefresh={() => void feed.refetch()} />}
      />
      {confirm ? <VoteConfirm {...confirm} /> : null}
    </View>
  );
}
