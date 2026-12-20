import type { Argument } from '@consensus/shared';
import { Pressable, View } from 'react-native';
import { useArguments } from '../../hooks/useArguments';
import { countLabel, timeAgo } from '../../lib/format';
import { Avatar } from '../../ui/Avatar';
import { Skeleton } from '../../ui/Feedback';
import { Txt } from '../../ui/Txt';
import { blurStyle } from '../../ui/webStyles';

/**
 * "Community replies": the best of a debate's arguments, on the featured card.
 * Until the reader has answered they are held back, so the card shows the
 * shape of them and asks for a side instead.
 */
export function CommunityReplies({
  debateId,
  argumentCount,
  open,
  onOpen,
}: {
  debateId: string;
  argumentCount: number;
  /** True once the reader has a side, which is when the arguments may be read. */
  open: boolean;
  onOpen: (post: Argument) => void;
}) {
  return (
    <>
      <View className="mb-[14px] flex-row items-baseline">
        <Txt size={13} weight="semibold" tone="ink">
          Community replies
        </Txt>
        <View className="flex-1" />
        <Txt size={11} tone="ink2">
          {open ? countLabel(argumentCount, 'argument', 'arguments') : 'Hidden'}
        </Txt>
      </View>
      {open ? <OpenReplies debateId={debateId} onOpen={onOpen} /> : <HiddenReplies argumentCount={argumentCount} />}
    </>
  );
}

/** The shape of three replies, unreadable on purpose, with the reason over them. */
function HiddenReplies({ argumentCount }: { argumentCount: number }) {
  return (
    <View className="relative min-h-[300px] flex-1">
      <View className="flex-col gap-[14px]" style={[blurStyle(5), { opacity: 0.3 }]} accessible={false} pointerEvents="none">
        <HiddenReply side="A" />
        <HiddenReply side="B" />
        <HiddenReply side="A" />
      </View>
      <View className="absolute top-0 bottom-0 left-0 right-0 items-center justify-center gap-[10px] px-2">
        <Txt size={14} weight="semibold" tone="ink">
          Answer first
        </Txt>
        <Txt size={12} tone="ink2" className="max-w-[260px] text-center leading-[18px]">
          {argumentCount > 0
            ? `Pick a side and all ${argumentCount} arguments open up. They stay hidden so nobody answers with the room.`
            : 'Pick a side to open the debate. Arguments stay hidden until you do, so nobody answers with the room.'}
        </Txt>
      </View>
    </View>
  );
}

function HiddenReply({ side }: { side: 'A' | 'B' }) {
  return (
    <View className={`flex-row gap-[10px] border-s-[3px] ps-3 ${side === 'A' ? 'border-sideA' : 'border-sideBEdge'}`}>
      <View className="h-[28px] w-[28px] shrink-0 rounded-[10px] bg-avatar" />
      <View className="flex-1 gap-1">
        <View className="h-[11px] w-[46%] rounded-[4px] bg-avatar" />
        <View className="h-[13px] w-full rounded-[4px] bg-avatar" />
        <View className="h-[13px] w-[84%] rounded-[4px] bg-avatar" />
        <View className="h-[11px] w-[38%] rounded-[4px] bg-avatar" />
      </View>
    </View>
  );
}

function OpenReplies({ debateId, onOpen }: { debateId: string; onOpen: (post: Argument) => void }) {
  const a = useArguments(debateId, 'A', 'top');
  const b = useArguments(debateId, 'B', 'top');

  if (a.isPending || b.isPending) {
    return (
      <View className="flex-col gap-[14px]">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[64px] rounded-[10px]" />
        ))}
      </View>
    );
  }
  if (a.isError || b.isError) {
    return (
      <Txt size={13} tone="ink3">
        Couldn&apos;t load the arguments.
      </Txt>
    );
  }

  // Both sides together, the ones that moved the most people first.
  const best = [...(a.data?.pages[0]?.items ?? []), ...(b.data?.pages[0]?.items ?? [])]
    .sort((x, y) => y.persuadedCount - x.persuadedCount || y.helpfulCount - x.helpfulCount)
    .slice(0, 3);
  if (best.length === 0) {
    return (
      <Txt size={13} tone="ink3">
        No arguments yet.
      </Txt>
    );
  }
  return (
    <View className="flex-col gap-[14px]">
      {best.map((post) => (
        <ReplyTeaser key={post.id} post={post} onPress={() => onOpen(post)} />
      ))}
    </View>
  );
}

function ReplyTeaser({ post, onPress }: { post: Argument; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open this argument"
      onPress={onPress}
      className={`flex-row gap-[10px] border-s-[3px] ps-3 ${post.authorSide === 'A' ? 'border-sideA' : 'border-sideBEdge'}`}
    >
      <Avatar url={post.author.avatarUrl} name={post.author.displayName} size={28} />
      <View className="min-w-0 flex-1">
        <Txt size={11} tone="ink" numberOfLines={1} auto>
          {post.author.displayName}
          <Txt size={11} tone="ink3">
            {' '}
            · {timeAgo(post.createdAt)}
          </Txt>
        </Txt>
        <Txt size={13} tone="ink2" numberOfLines={3} className="mt-1 leading-[19px]" auto>
          {post.body}
        </Txt>
        {post.persuadedCount > 0 ? (
          <Txt size={11} tone="ink3" className="mt-1">
            {post.persuadedCount.toLocaleString()} found this persuasive
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}
