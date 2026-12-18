import type { Argument, DebateDetail } from '@consensus/shared';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useAuthState, useRequireAuth } from '../../auth';
import { LinkifiedText } from '../../components/LinkifiedText';
import { SideBadge } from '../../components/SideBadge';
import { useHelpful } from '../../hooks/useHelpful';
import { timeAgo } from '../../lib/format';
import { PostMenu } from '../moderation/PostMenu';
import { CreditButton } from './CreditButton';
import { MindChangeSheet } from './MindChangeSheet';

type Props = {
  post: Argument;
  debate: DebateDetail;
  /** Overrides the default report/block menu. */
  menu?: ReactNode;
  showReplyLink?: boolean;
  /** Columns are already labelled and striped by side, so they hide the badge. */
  showSideBadge?: boolean;
  /** Renders an inline "Reply" button (thread screen). */
  onReply?: () => void;
};

/** One argument or reply. Used by the debate page and the reply thread. */
export function ArgumentCard({ post, debate, menu, showReplyLink = true, showSideBadge = true, onReply }: Props) {
  const helpful = useHelpful(debate.id);
  const requireAuth = useRequireAuth();
  const { signedIn } = useAuthState();
  const [crediting, setCrediting] = useState(false);
  const [voteFirstHint, setVoteFirstHint] = useState(false);
  const isOpen = debate.status === 'open';
  const sideLabel = post.authorSide === 'A' ? debate.sideALabel : debate.sideBLabel;
  const canCredit =
    isOpen &&
    debate.myStance !== null &&
    post.authorSide !== debate.myStance &&
    !post.viewer.isMine &&
    !post.viewer.credited;
  const marked = post.viewer.markedHelpful;
  const canMarkHelpful = isOpen && debate.myStance !== null && !post.viewer.isMine;
  const needsVoteToMark = isOpen && debate.myStance === null && !post.viewer.isMine;
  const onStrongPoint = () => {
    if (needsVoteToMark && signedIn) return setVoteFirstHint(true);
    requireAuth(() => helpful.mutate({ argumentId: post.id, on: !marked }));
  };
  const openAuthor = () => {
    if (post.author.username) router.push(`/u/${post.author.username}`);
  };

  return (
    <View className="flex-row overflow-hidden rounded-2xl border border-border bg-bg">
      <View className={`w-1 ${post.authorSide === 'A' ? 'bg-sideA' : 'bg-sideB'}`} />
      <View className="flex-1 gap-2 p-3">
        <View className="flex-row items-center gap-2">
          {showSideBadge && <SideBadge side={post.authorSide} label={sideLabel} />}
          <Pressable onPress={openAuthor} disabled={!post.author.username} className="flex-shrink">
            <Text className="text-sm font-semibold text-fg" numberOfLines={1} style={{ writingDirection: 'auto' }}>
              {post.author.displayName}
            </Text>
          </Pressable>
          <Text className="text-xs text-muted">{timeAgo(post.createdAt)}</Text>
          <View className="flex-1" />
          {menu ?? (
            <PostMenu targetType={post.depth === 0 ? 'argument' : 'reply'} targetId={post.id} author={post.author} />
          )}
        </View>
        {post.authorChangedSide && (
          <Text className="self-start rounded-full bg-surface px-2 py-0.5 text-xs italic text-muted">
            author later changed their mind
          </Text>
        )}
        <LinkifiedText className="text-base text-fg">{post.body}</LinkifiedText>
        {post.imageUrl && (
          <Image
            source={{ uri: post.imageUrl }}
            className="aspect-video w-full rounded-xl bg-surface"
            resizeMode="cover"
            accessibilityLabel="Attached image"
          />
        )}
        <View className="flex-row flex-wrap items-center gap-x-4 gap-y-2">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: marked, disabled: !canMarkHelpful && !needsVoteToMark }}
            disabled={!canMarkHelpful && !needsVoteToMark}
            onPress={onStrongPoint}
          >
            <Text className={`text-sm font-semibold ${marked ? 'text-primary' : 'text-muted'}`}>
              {marked ? '★' : '☆'} Strong point · {post.helpfulCount}
            </Text>
          </Pressable>
          {post.persuadedCount > 0 && (
            <Text className="text-sm font-semibold text-success">
              Changed {post.persuadedCount} {post.persuadedCount === 1 ? 'mind' : 'minds'}
            </Text>
          )}
          {onReply && (
            <Pressable accessibilityRole="button" onPress={onReply}>
              <Text className="text-sm font-semibold text-primary">Reply</Text>
            </Pressable>
          )}
          {showReplyLink && (
            <Pressable accessibilityRole="link" onPress={() => router.push(`/d/${debate.id}/t/${post.id}`)}>
              <Text className="text-sm text-primary">
                {post.replyCount > 0 ? `${post.replyCount} ${post.replyCount === 1 ? 'reply' : 'replies'}` : 'Reply'}
              </Text>
            </Pressable>
          )}
          {post.viewer.credited && <Text className="text-sm text-success">You credited this</Text>}
        </View>
        {voteFirstHint && <Text className="text-sm text-muted">Vote first to mark strong points.</Text>}
        {canCredit && (
          <CreditButton
            side={post.authorSide}
            nextMindChangeAt={debate.nextMindChangeAt}
            onPress={() => requireAuth(() => setCrediting(true))}
          />
        )}
      </View>
      {crediting && <MindChangeSheet debate={debate} post={post} onClose={() => setCrediting(false)} />}
    </View>
  );
}
