import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Head from 'expo-router/head';
import { useRouter } from 'expo-router';
import { errorText } from '../../src/api/errors';
import { VoteConfirm } from '../../src/features/debate/VoteConfirm';
import type { FeedConfirm } from '../../src/features/feed/useFeedVote';
import { searchDebates, type SearchOrder } from '../../src/features/search/searchDebates';
import { SearchResults } from '../../src/features/search/SearchResults';
import { useFeed } from '../../src/hooks/useFeed';
import { useMyStances } from '../../src/hooks/useMyStances';
import { useFeedStore } from '../../src/stores/feedStore';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { Loading } from '../../src/ui/Loading';
import { Page } from '../../src/ui/Page';
import { SearchField } from '../../src/ui/SearchField';
import { Segmented } from '../../src/ui/Segmented';
import { PageTitle } from '../../src/ui/PageTitle';
import { Txt } from '../../src/ui/Txt';

// Spelled out: Tailwind only builds the class names it can see in the source.
const ORDER_OPTIONS: { key: SearchOrder; label: string }[] = [
  { key: 'trending', label: 'Trending' },
  { key: 'new', label: 'Newest' },
  { key: 'minds', label: 'Most minds changed' },
];

/** Search the debates already loaded in the feed, by question, answer, tag or author. */
export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  // The search waits for the typing to settle before it runs.
  const [debounced, setDebounced] = useState('');
  const [order, setOrder] = useState<SearchOrder>('trending');
  // One confirm sheet for the page: every row asks it.
  const [confirm, setConfirm] = useState<FeedConfirm | null>(null);

  useEffect(() => {
    // Escape empties the box, and that search runs at once.
    if (query === '') {
      setDebounced('');
      return;
    }
    const timer = setTimeout(() => setDebounced(query), 110);
    return () => clearTimeout(timer);
  }, [query]);

  // The feed's trending list is what the search looks through.
  const feed = useFeed('trending', null, null);
  const debates = feed.data?.pages.flatMap((page) => page.items) ?? [];
  const results = searchDebates(debates, debounced, order);
  const stances = useMyStances();
  const showTag = useFeedStore((state) => state.showTag);
  // A hashtag tapped on a card narrows the feed; from here that means going back to it.
  const onTagPress = (tag: string) => {
    showTag(tag);
    router.push('/');
  };

  const body = feed.isPending ? (
    <Loading />
  ) : feed.isError ? (
    <EmptyState
      title="Couldn't load debates"
      body={errorText(feed.error)}
      actionLabel="Try again"
      onAction={() => void feed.refetch()}
    />
  ) : (
    <>
      {/* The count stays and the order control wraps, rather than the count being squeezed. */}
      <View className="mb-[14px] mt-[18px] flex-row items-center gap-3">
        <Txt size={15} weight="semibold" tone="ink" heading={2} className="shrink-0 tracking-[-0.01em]">
          {results.length === 1 ? '1 debate' : `${results.length} debates`}
        </Txt>
        <View className="flex-1" />
        <Segmented size="md" label="Order the results" options={ORDER_OPTIONS} value={order} onChange={setOrder} />
      </View>
      {results.length === 0 && debounced.trim() ? (
        <EmptyState
          title={`No debate matches “${debounced.trim()}”`}
          body="Try fewer words, or start the debate yourself."
          actionLabel="Start a debate"
          onAction={() => router.push('/new')}
        />
      ) : (
        <>
          {results.length > 0 ? (
            <SearchResults
              results={results}
              featuredId={debates[0]?.id ?? null}
              stances={stances}
              onTagPress={onTagPress}
              askVote={setConfirm}
            />
          ) : null}
          {results.length > 0 && feed.hasNextPage ? (
            <Button
              label="Search more debates"
              variant="ghost"
              size="sm"
              className="mt-3"
              busy={feed.isFetchingNextPage}
              onPress={() => void feed.fetchNextPage()}
            />
          ) : null}
        </>
      )}
    </>
  );

  return (
    <Page width="search">
      <Head>
        <title>Search · Consensus</title>
      </Head>
      {/* The search box is the page's face, so the title reads to screen readers only. */}
      <PageTitle>Search debates</PageTitle>
      <SearchField value={query} onChangeText={setQuery} label="Search debates" autoFocus />
      {body}
      {confirm ? <VoteConfirm {...confirm} /> : null}
    </Page>
  );
}
