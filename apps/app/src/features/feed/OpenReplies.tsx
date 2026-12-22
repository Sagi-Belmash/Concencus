import type { Argument } from '@consensus/shared';
import { View } from 'react-native';
import { useArguments } from '../../hooks/useArguments';
import { Skeleton } from '../../ui/Skeleton';
import { Txt } from '../../ui/Txt';
import { ReplyTeaser } from './ReplyTeaser';

/** The best of a debate's arguments, both sides together, the ones that moved the most people first. */
export function OpenReplies({
  debateId,
  sideALabel,
  sideBLabel,
  onOpen,
}: {
  debateId: string;
  sideALabel: string;
  sideBLabel: string;
  onOpen: (post: Argument) => void;
}) {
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
        <ReplyTeaser
          key={post.id}
          post={post}
          sideLabel={post.authorSide === 'A' ? sideALabel : sideBLabel}
          onPress={() => onOpen(post)}
        />
      ))}
    </View>
  );
}
