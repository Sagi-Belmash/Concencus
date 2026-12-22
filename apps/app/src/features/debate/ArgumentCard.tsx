import type { Argument, DebateDetail } from '@consensus/shared';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Image, Platform, Pressable, View, type ViewProps } from 'react-native';
import { useAuthState, useRequireAuth } from '../../auth';
import { FlameMark } from '../../components/FlameMark';
import { LinkifiedText } from '../../components/LinkifiedText';
import { useHelpful } from '../../hooks/useHelpful';
import { countLabel, timeAgo, waitLabel } from '../../lib/format';
import { ActButton } from '../../ui/ActButton';
import { Avatar } from '../../ui/Avatar';
import { Icon } from '../../ui/Icon';
import { SideTag, Tag } from '../../ui/Tags';
import { Txt, type TxtSize } from '../../ui/Txt';
import { argGlowStyle, creditedRingStyle } from '../../ui/webStyles';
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
  /** "Reply" on a card with no replies drops "@author " into the reader's own composer instead of routing. */
  onReplyToAuthor?: (authorName: string) => void;
};

/** An argument still turning people: the flame lights from this many minds changed on. */
const HOT_FROM = 40;

function waitMsUntil(iso: string | null): number {
  if (!iso) return 0;
  return Math.max(0, new Date(iso).getTime() - Date.now());
}

/** One argument or reply. Used by the debate page and the thread page. */
export function ArgumentCard({ post, debate, variant = 'card', menu, onReply, onReplyToAuthor }: Props) {
  const helpful = useHelpful(debate.id);
  const requireAuth = useRequireAuth();
  const { signedIn } = useAuthState();
  const [crediting, setCrediting] = useState(false);
  const [voteFirstHint, setVoteFirstHint] = useState(false);
  // The report control shows itself while the card is under a mouse pointer (web).
  const [hovered, setHovered] = useState(false);
  const isOpen = debate.status === 'open';
  const sideLabel = post.authorSide === 'A' ? debate.sideALabel : debate.sideBLabel;
  const canCredit =
    isOpen && debate.myStance !== null && post.authorSide !== debate.myStance && !post.viewer.isMine && !post.viewer.credited;
  const waitMs = waitMsUntil(debate.nextMindChangeAt);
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
  // A side is marked by its corner light, not a line down the edge.
  const box =
    variant === 'reply' ? '' : variant === 'root' ? 'rounded-[16px] border border-line bg-card p-5' : 'rounded-[14px] border border-line bg-card p-4';
  const body =
    variant === 'root' ? 'mt-3 text-15 leading-6 text-ink' : reply ? 'mt-[7px] text-13 leading-5 text-ink2' : 'mt-[10px] text-14 leading-[22px] text-ink';

  // react-native-web forwards the mouse events; the shared View types do not name them.
  const hoverProps: ViewProps =
    Platform.OS === 'web' && variant === 'card'
      ? ({ onMouseEnter: () => setHovered(true), onMouseLeave: () => setHovered(false) } as ViewProps)
      : {};

  return (
    <View
      className={box}
      style={[
        variant === 'card' ? argGlowStyle(post.authorSide) : null,
        // An argument the reader credited keeps a quiet ring.
        variant === 'card' && post.viewer.credited ? creditedRingStyle() : null,
      ]}
      {...hoverProps}
    >
      <View className="flex-row flex-wrap items-center gap-[9px]">
        <Pressable
          onPress={openAuthor}
          disabled={!post.author.username}
          accessibilityRole="link"
          accessibilityLabel={post.author.displayName}
          className="flex-row items-center gap-[9px]"
        >
          <Avatar url={post.author.avatarUrl} name={post.author.displayName} size={reply ? 24 : 26} />
          <Txt size={nameSize} weight="medium" tone="ink" auto>
            {post.author.displayName}
          </Txt>
        </Pressable>
        <SideTag side={post.authorSide} label={sideLabel} />
        {post.persuadedCount >= HOT_FROM ? <FlameMark size={13} /> : null}
        <Txt size={11} tone="ink3">
          {timeAgo(post.createdAt)}
        </Txt>
        {post.authorChangedSide ? (
          <Tag icon={<Icon name="swap" size={12} className="text-ink3" />}>author later changed their mind</Tag>
        ) : null}
        <View className="flex-1" />
        {menu ?? <PostMenu targetType={post.depth === 0 ? 'argument' : 'reply'} targetId={post.id} author={post.author} hide={variant === 'card' && !hovered} />}
      </View>

      <LinkifiedText className={body} selectable>
        {post.body}
      </LinkifiedText>

      {post.imageUrl ? (
        <Image
          source={{ uri: post.imageUrl }}
          className="mt-3 h-[150px] w-full rounded-[12px] border border-line bg-raised"
          resizeMode="cover"
          accessibilityLabel="Attached image"
        />
      ) : null}

      <View className={`flex-row flex-wrap items-center gap-[6px] ${variant === 'root' ? 'mt-[14px]' : reply ? 'mt-2' : 'mt-3'}`}>
        <ActButton
          icon="bolt"
          label="Found this persuasive"
          iconOnly
          side={post.authorSide}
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
            onPress={() =>
              post.replyCount === 0 && onReplyToAuthor
                ? onReplyToAuthor(post.author.displayName)
                : router.push(`/d/${debate.id}/t/${post.id}`)
            }
          />
        ) : null}
        {onReply ? <ActButton icon="reply" label="Reply" onPress={onReply} /> : null}
        {canCredit ? (
          <ActButton icon="swap" label="This changed my mind" disabled={waitMs > 0} onPress={() => requireAuth(() => setCrediting(true))} />
        ) : null}
        {/* The credited ring is a web shadow; native keeps the tag instead. */}
        {Platform.OS !== 'web' && post.viewer.credited ? <Tag icon={<Icon name="check" size={13} className="text-ok" />}>You credited this</Tag> : null}
        <View className="flex-1" />
        {reply ? null : (
          <Txt size={11} tone="ink3" className="tabular-nums">
            {countLabel(post.persuadedCount, 'mind changed', 'minds changed')}
          </Txt>
        )}
      </View>

      {voteFirstHint ? (
        <Txt size={12} tone="ink3" className="mt-2">
          Pick a side to mark strong points.
        </Txt>
      ) : null}
      {waitMs > 0 && canCredit ? (
        <Txt size={11} tone="ink3" className="mt-1.5">
          You can change your mind again in {waitLabel(waitMs)}.
        </Txt>
      ) : null}
      {crediting ? <MindChangeSheet debate={debate} post={post} onClose={() => setCrediting(false)} /> : null}
    </View>
  );
}
