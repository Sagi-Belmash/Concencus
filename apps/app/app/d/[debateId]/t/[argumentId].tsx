import { router, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isApiError } from '../../../../src/api/client';
import { errorText } from '../../../../src/api/errors';
import { MindChangeToast } from '../../../../src/features/debate/MindChangeToast';
import { mustVoteToRead, VoteToReadGate } from '../../../../src/features/debate/VoteToReadGate';
import { StateView } from '../../../../src/features/profile/StateView';
import { ThreadRoot } from '../../../../src/features/thread/ThreadRoot';
import { buildThread, countNodes } from '../../../../src/features/thread/buildThread';
import { ReplyHint } from '../../../../src/features/thread/ReplyHint';
import { ThreadHeader } from '../../../../src/features/thread/ThreadHeader';
import { ThreadNodeView } from '../../../../src/features/thread/ThreadNodeView';
import { useDebate } from '../../../../src/hooks/useDebate';
import { useReplies } from '../../../../src/hooks/useReplies';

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

  const body = () => {
    if (replies.isPending || debate.isPending) return <StateView loading />;
    const error = (!replies.data && replies.error) || (!debate.data && debate.error);
    if (error) {
      if (isApiError(error) && error.code === 'NOT_FOUND') {
        return <StateView message="This thread doesn't exist or was removed." />;
      }
      return <StateView message={errorText(error)} onRetry={() => void refresh()} />;
    }
    if (!parent || !debate.data) return null;
    const d = debate.data;
    if (mustVoteToRead(d)) {
      return (
        <View className="mx-auto w-full max-w-2xl p-4">
          <VoteToReadGate debate={d} linkToDebate />
        </View>
      );
    }
    const canReply = d.status === 'open' && d.myStance !== null;

    return (
      <ScrollView
        className="flex-1 bg-surface"
        contentContainerClassName="mx-auto w-full max-w-2xl gap-4 p-4"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
        keyboardShouldPersistTaps="handled"
      >
        {parent.parentId ? (
          <Pressable onPress={() => router.push(`/d/${debateId}/t/${parent.parentId}`)} accessibilityRole="link">
            <Text className="text-sm text-primary">↑ Up the thread</Text>
          </Pressable>
        ) : null}
        <ThreadRoot
          post={parent}
          debate={d}
          canReply={canReply}
          replyTotal={Math.max(countNodes(tree), replies.hasNextPage ? parent.replyCount : 0)}
          replyingTo={replyingTo} onReply={setReplyingTo}
        />
        <ReplyHint debate={d} />
        {tree.length === 0 ? (
          <Text className="py-6 text-center text-muted">No replies yet.</Text>
        ) : (
          <View className="gap-3">
            {tree.map((node) => (
              <ThreadNodeView
                key={node.post.id}
                node={node}
                debate={d}
                canReply={canReply}
                replyingTo={replyingTo}
                onReply={setReplyingTo}
              />
            ))}
          </View>
        )}
        {replies.hasNextPage ? (
          <Pressable
            onPress={() => void replies.fetchNextPage()}
            disabled={replies.isFetchingNextPage}
            className="items-center rounded-full border border-border py-2"
          >
            <Text className="font-semibold text-fg">
              {replies.isFetchingNextPage ? 'Loading…' : 'Load more replies'}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <Head>
        <title>{debate.data ? `Thread · ${debate.data.title} · Consensus` : 'Thread · Consensus'}</title>
      </Head>
      <ThreadHeader debateId={debateId} debate={debate.data} />
      {body()}
      <MindChangeToast debateId={debateId} />
    </SafeAreaView>
  );
}
