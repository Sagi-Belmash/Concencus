import { useRouter } from 'expo-router';
import Head from 'expo-router/head';
import { FlatList, RefreshControl, View } from 'react-native';
import { errorText } from '../../src/api/errors';
import { DebateCard } from '../../src/features/feed/DebateCard';
import { FeedHeader } from '../../src/features/feed/FeedHeader';
import { StateMessage } from '../../src/features/feed/StateMessage';
import { useFeed } from '../../src/hooks/useFeed';
import { useFeedStore } from '../../src/stores/feedStore';

export default function FeedScreen() {
  const router = useRouter();
  const sort = useFeedStore((s) => s.sort);
  const category = useFeedStore((s) => s.category);
  const tag = useFeedStore((s) => s.tag);
  const setTag = useFeedStore((s) => s.setTag);
  const showTag = useFeedStore((s) => s.showTag);
  const feed = useFeed(sort, category, tag);
  const items = feed.data?.pages.flatMap((p) => p.items) ?? [];

  const empty = feed.isPending ? (
    <StateMessage loading />
  ) : feed.isError ? (
    <StateMessage
      title="Couldn't load debates"
      body={errorText(feed.error)}
      actionLabel="Try again"
      onAction={() => void feed.refetch()}
    />
  ) : tag ? (
    <StateMessage
      title={`No debates tagged #${tag}`}
      body="Try another tag or topic."
      actionLabel={`Clear #${tag}`}
      onAction={() => setTag(null)}
    />
  ) : (
    <StateMessage
      title="No debates here yet"
      body="Be the first to start one."
      actionLabel="Start a debate"
      onAction={() => router.push('/new')}
    />
  );

  return (
    <View className="flex-1 bg-surface">
      <Head>
        <title>Consensus</title>
      </Head>
      <FlatList
        data={items}
        keyExtractor={(d) => d.id}
        renderItem={({ item }) => (
          <DebateCard debate={item} onPress={() => router.push(`/d/${item.id}`)} onTagPress={showTag} />
        )}
        ListHeaderComponent={<FeedHeader />}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={() => <View className="h-3" />}
        contentContainerClassName="w-full max-w-3xl self-center p-4"
        onEndReached={() => {
          if (feed.hasNextPage && !feed.isFetchingNextPage) void feed.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl refreshing={feed.isRefetching && !feed.isFetchingNextPage} onRefresh={() => void feed.refetch()} />
        }
      />
    </View>
  );
}
