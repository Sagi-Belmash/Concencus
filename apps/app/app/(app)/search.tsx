import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Head from 'expo-router/head';
import { useRouter } from 'expo-router';
import type { DebateSummary } from '@consensus/shared';
import { useFeed } from '../../src/hooks/useFeed';
import { BackLink } from '../../src/ui/BackLink';
import { Button } from '../../src/ui/Button';
import { Field } from '../../src/ui/Field';
import { Loading } from '../../src/ui/Feedback';
import { Meta } from '../../src/ui/Meta';
import { Page } from '../../src/ui/Page';
import { SplitBar } from '../../src/ui/SplitBar';
import { Txt } from '../../src/ui/Txt';
import { hashtag } from '../../src/lib/hashtag';

/** Search the debates already loaded in the feed, by question, side or discussion. */
export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const feed = useFeed('top', null, null);
  const debates = feed.data?.pages.flatMap((page) => page.items) ?? [];
  const needle = query.trim().toLowerCase();
  const results = needle
    ? debates.filter((d) =>
        [d.title, d.sideALabel, d.sideBLabel, d.category?.name].some((text) => text?.toLowerCase().includes(needle)),
      )
    : [];

  return (
    <Page width="search">
      <Head>
        <title>Search · Consensus</title>
      </Head>
      <BackLink />
      <Txt size={24} weight="semibold" tone="ink" auto className="mb-5 tracking-[-0.02em]">
        Search debates
      </Txt>
      <Field
        label="Search debates"
        value={query}
        onChangeText={setQuery}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      <View className="mt-6">
        {needle === '' ? (
          <Txt size={13} tone="ink3" auto className="leading-5">
            Search the question, either side, or the discussion it sits in.
          </Txt>
        ) : feed.isPending ? (
          <Loading />
        ) : results.length === 0 ? (
          <Txt size={13} tone="ink3" auto className="leading-5">
            No debates match “{query.trim()}”.
          </Txt>
        ) : (
          <View className="flex-col">
            {results.map((debate) => (
              <SearchRow key={debate.id} debate={debate} onOpen={() => router.push(`/d/${debate.id}`)} />
            ))}
            {feed.hasNextPage ? (
              <Button
                label="Search more debates"
                variant="ghost"
                size="sm"
                className="mt-3"
                busy={feed.isFetchingNextPage}
                onPress={() => void feed.fetchNextPage()}
              />
            ) : null}
          </View>
        )}
      </View>
    </Page>
  );
}

function SearchRow({ debate, onOpen }: { debate: DebateSummary; onOpen: () => void }) {
  const votes = debate.counts.votesA + debate.counts.votesB;
  return (
    <Pressable onPress={onOpen} accessibilityRole="link" className="flex-row items-center gap-3 border-b border-line py-3">
      <View className="min-w-0 flex-1 flex-col gap-1">
        <Txt size={14} weight="medium" tone="ink" auto numberOfLines={2}>
          {debate.title}
        </Txt>
        <Meta
          items={[debate.category && hashtag(debate.category.name), `${debate.sideALabel} / ${debate.sideBLabel}`, `${votes.toLocaleString()} votes`]}
        />
      </View>
      <View className="w-[150px] shrink-0">
        <SplitBar votesA={debate.counts.votesA} votesB={debate.counts.votesB} height={6} tone="wash" />
      </View>
    </Pressable>
  );
}
