import type { Argument, DebateDetail } from '@consensus/shared';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useAuthState, useRequireAuth } from '../../auth';
import { LinkifiedText } from '../../components/LinkifiedText';
import { useHelpful } from '../../hooks/useHelpful';
import { countLabel, timeAgo } from '../../lib/format';
import { ActButton } from '../../ui/ActButton';
import { Avatar } from '../../ui/Avatar';
import { Icon } from '../../ui/Icon';
import { SideTag, Tag } from '../../ui/Tags';
import { Txt, type TxtSize } from '../../ui/Txt';
import { argGlowStyle } from '../../ui/webStyles';
import { PostMenu } from '../moderation/PostMenu';
import { MindChangeSheet } from './MindChangeSheet';

type Props = {
  post: Argument;
  debate: DebateDetail;
  /** `card`: in a column of the debate page. `root`: the top of a thread page. `reply`: a line inside a thread. */
  variant?: 'card' | 'root' | 'reply';
  /** Replaces the default report button. */
  menu?: ReactNode;
  /** Adds a "Reply" action that calls back instead of opening the thread. */
  onReply?: () => void;
};

const HOUR_MS = 3_600_000;

function hoursUntil(iso: string | null): number {
  if (!iso) return 0;
  const ms = new Date(iso).getTime() - Date.now();
  return ms > 0 ? Math.ceil(ms / HOUR_MS) : 0;
}

/** One argument or reply. Used by the debate page and the thread page. */
export function ArgumentCard({ post, debate, variant = 'card', menu, onReply }: Props) {
  const helpful = useHelpful(debate.id);
  const requireAuth = useRequireAuth();
  const { signedIn } = useAuthState();
  const [crediting, setCrediting] = useState(false);
  const [voteFirstHint, setVoteFirstHint] = useState(false);
  const isOpen = debate.status === 'open';
  const sideLabel = post.authorSide === 'A' ? debate.sideALabel : debate.sideBLabel;
  const canCredit =
    isOpen && debate.myStance !== null && post.authorSide !== debate.myStance && !post.viewer.isMine && !post.viewer.credited;
  const cooldownHours = hoursUntil(debate.nextMindChangeAt);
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

  const reply = variant === 'reply';
  const nameSize: TxtSize = reply ? 12 : 13;
  const box =
    variant === 'reply'
      ? ''
      : variant === 'root'
        ? 'rounded-[16px] border border-line bg-card p-5'
        : `rounded-[14px] border border-line bg-card p-4 ${post.authorSide === 'A' ? 'border-s-[3px] border-s-sideA' : 'border-s-[3px] border-s-sideBEdge'}`;
  const body =
    variant === 'root' ? 'mt-3 text-15 leading-6 text-ink' : reply ? 'mt-[7px] text-13 leading-5 text-ink2' : 'mt-[10px] text-14 leading-[22px] text-ink';

  return (
    <View className={box} style={variant === 'card' ? argGlowStyle(post.authorSide) : undefined}>
      <View className="flex-row flex-wrap items-center gap-[9px]">
        <Pressable onPress={openAuthor} disabled={!post.author.username} className="flex-row items-center gap-[9px]">
          <Avatar url={post.author.avatarUrl} name={post.author.displayName} size={reply ? 24 : 26} />
          <Txt size={nameSize} weight="medium" tone="ink" auto>
            {post.author.displayName}
          </Txt>
        </Pressable>
        <SideTag side={post.authorSide} label={sideLabel} />
        <Txt size={11} tone="ink3">
          {timeAgo(post.createdAt)}
        </Txt>
        {variant === 'card' ? <View className="flex-1" /> : null}
        {variant === 'card' ? menu ?? <PostMenu targetType={post.depth === 0 ? 'argument' : 'reply'} targetId={post.id} author={post.author} /> : null}
      </View>

      {post.authorChangedSide ? (
        <View className="mt-2 self-start">
          <Tag icon={<Icon name="swap" size={13} className="text-ink2" />}>author later changed their mind</Tag>
        </View>
      ) : null}

      <LinkifiedText className={body} selectable>
        {post.body}
      </LinkifiedText>

      {post.imageUrl ? (
        <Image
          source={{ uri: post.imageUrl }}
          className="mt-3 h-[150px] w-full rounded-[12px] bg-raised"
          resizeMode="cover"
          accessibilityLabel="Attached image"
        />
      ) : null}

      <View className={`flex-row flex-wrap items-center gap-[6px] ${variant === 'root' ? 'mt-[14px]' : reply ? 'mt-2' : 'mt-3'}`}>
        <ActButton
          icon="bolt"
          label="Found this persuasive"
          iconOnly
          count={post.helpfulCount}
          on={marked}
          disabled={!canMarkHelpful && !needsVoteToMark}
          onPress={onStrongPoint}
        />
        {variant === 'card' ? (
          <ActButton
            icon="reply"
            label={post.replyCount > 0 ? 'replies' : 'Reply'}
            count={post.replyCount > 0 ? post.replyCount : undefined}
            onPress={() => router.push(`/d/${debate.id}/t/${post.id}`)}
          />
        ) : null}
        {onReply ? <ActButton icon="reply" label="Reply" onPress={onReply} /> : null}
        {canCredit ? (
          <ActButton icon="swap" label="This changed my mind" disabled={cooldownHours > 0} onPress={() => requireAuth(() => setCrediting(true))} />
        ) : null}
        {post.viewer.credited ? <Tag icon={<Icon name="check" size={13} className="text-ok" />}>You credited this</Tag> : null}
        {variant === 'card' || variant === 'root' ? <View className="flex-1" /> : null}
        {post.persuadedCount > 0 ? (
          <Txt size={11} tone="ink3" className="tabular-nums">
            {countLabel(post.persuadedCount, 'mind changed', 'minds changed')}
          </Txt>
        ) : null}
      </View>

      {voteFirstHint ? (
        <Txt size={12} tone="ink3" className="mt-2">
          Pick a side to mark strong points.
        </Txt>
      ) : null}
      {cooldownHours > 0 && canCredit ? (
        <Txt size={11} tone="ink3" className="mt-1.5">
          You can change your mind again in {cooldownHours}h.
        </Txt>
      ) : null}
      {crediting ? <MindChangeSheet debate={debate} post={post} onClose={() => setCrediting(false)} /> : null}
    </View>
  );
}
