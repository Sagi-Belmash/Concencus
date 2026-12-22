import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { isApiError } from '../../../../../src/api/client';
import { errorText } from '../../../../../src/api/errors';
import { AnswerFirst } from '../../../../../src/features/debate/AnswerFirst';
import { mustVoteToRead } from '../../../../../src/features/debate/voteGate';
import { buildThread, countNodes } from '../../../../../src/features/thread/buildThread';
import { ReplyComposer } from '../../../../../src/features/thread/ReplyComposer';
import { ReplyHint } from '../../../../../src/features/thread/ReplyHint';
import { ThreadNodeView } from '../../../../../src/features/thread/ThreadNodeView';
import { ThreadRoot } from '../../../../../src/features/thread/ThreadRoot';
import { useDebate } from '../../../../../src/hooks/useDebate';
import { useReplies } from '../../../../../src/hooks/useReplies';
import { BackLink } from '../../../../../src/ui/BackLink';
import { Button } from '../../../../../src/ui/Button';
import { EmptyState } from '../../../../../src/ui/EmptyState';
import { Loading } from '../../../../../src/ui/Feedback';
import { Page } from '../../../../../src/ui/Page';
import { PageTitle } from '../../../../../src/ui/PageTitle';
import { Txt } from '../../../../../src/ui/Txt';

/** A reply thread: the argument it hangs from, then the replies, three deep. */
export default function ThreadScreen() {
  const { debateId = '', argumentId = '' } = useLocalSearchParams<{ debateId: string; argumentId: string }>();
  const debate = useDebate(debateId);
  const replies = useReplies(argumentId);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const parent = replies.data?.pages[0]?.parent;
  const tree = useMemo(
    () => buildThread(argumentId, replies.data?.pages.flatMap((p) => p.items) ?? []),
    [argumentId, replies.data],
  );

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([replies.refetch(), debate.refetch()]);
    setRefreshing(false);
  };

  // The design gives the back link room below it before the debate's title line.
  const back = (
    <View className="mb-3">
      <BackLink label="Back to the debate" fallback={`/d/${debateId}`} />
    </View>
  );

  if (replies.isPending || debate.isPending) return <Loading />;
  const error = (!replies.data && replies.error) || (!debate.data && debate.error);
  if (error) {
    const missing = isApiError(error) && error.code === 'NOT_FOUND';
    return (
      <Page width="debate">
        {back}
        <EmptyState
          title={missing ? "This thread doesn't exist" : "Couldn't load this thread"}
          body={missing ? 'It may have been removed.' : errorText(error)}
          actionLabel={missing ? 'Go to the debate' : 'Try again'}
          onAction={() => (missing ? router.replace(`/d/${debateId}`) : void refresh())}
        />
      </Page>
    );
  }
  if (!parent || !debate.data) return null;
  const d = debate.data;

  const heading = (
    <>
      <PageTitle>Reply thread</PageTitle>
      {back}
      <Txt size={11} tone="ink3" auto numberOfLines={2} className="mb-[10px]">
        {d.title}
      </Txt>
    </>
  );

  if (mustVoteToRead(d)) {
    return (
      <Page width="debate">
        {heading}
        <AnswerFirst argumentCount={d.counts.argumentCount} />
      </Page>
    );
  }

  const canReply = d.status === 'open' && d.myStance !== null;
  const replyTotal = Math.max(countNodes(tree), replies.hasNextPage ? parent.replyCount : 0);

  return (
    <Page
      width="debate"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
      keyboardShouldPersistTaps="handled"
    >
      <Head>
        <title>Thread · {d.title} · Consensus</title>
      </Head>
      {heading}
      {parent.parentId ? (
        <Pressable
          onPress={() => router.push(`/d/${debateId}/t/${parent.parentId}`)}
          accessibilityRole="link"
          className="mb-2 self-start rounded-[9px] py-1 pe-3"
        >
          <Txt size={12} tone="ink2">
            ↑ Up the thread
          </Txt>
        </Pressable>
      ) : null}
      <ThreadRoot post={parent} debate={d} replyingTo={replyingTo} onReply={setReplyingTo} />

      <View className="mt-4 flex-row items-center gap-[10px]">
        <Txt size={15} weight="semibold" tone="ink" heading={2} className="tracking-[-0.01em]">
          {replyTotal === 1 ? '1 reply' : `${replyTotal} replies`}
        </Txt>
        <View className="flex-1" />
        <Txt size={11} tone="ink3">
          Threads go three deep
        </Txt>
      </View>
      <View className="mt-1.5 flex-col">
        {tree.length === 0 ? (
          <Txt size={13} tone="ink3" className="py-4">
            No replies yet.
          </Txt>
        ) : (
          tree.map((node) => (
            <ThreadNodeView key={node.post.id} node={node} debate={d} canReply={canReply} replyingTo={replyingTo} onReply={setReplyingTo} />
          ))
        )}
      </View>
      {replies.hasNextPage ? (
        <Button label="Load more replies" variant="ghost" size="sm" className="mt-3" busy={replies.isFetchingNextPage} onPress={() => void replies.fetchNextPage()} />
      ) : null}
      <View className="mt-4">
        {canReply && replyingTo === null ? (
          <ReplyComposer
            key={parent.id}
            debateId={debateId}
            parentId={parent.id}
            parentName={parent.author.displayName}
            titled={false}
            placeholder="Reply to this thread"
            onDone={() => setReplyingTo(null)}
          />
        ) : (
          <ReplyHint debate={d} />
        )}
      </View>
    </Page>
  );
}
