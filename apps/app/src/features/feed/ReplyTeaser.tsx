import type { Argument } from '@consensus/shared';
import { Pressable, View } from 'react-native';
import { timeAgo } from '../../lib/format';
import { Avatar } from '../../ui/Avatar';
import { Meta } from '../../ui/Meta';
import { Txt } from '../../ui/Txt';
import { replyGlowStyle } from '../../ui/webStyles';

/** One of the best arguments, as a few lines: who wrote it, which side, when, and all of it. */
export function ReplyTeaser({ post, sideLabel, onPress }: { post: Argument; sideLabel: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open this argument"
      onPress={onPress}
      className="flex-row gap-[10px] rounded-[12px] px-3 py-[10px]"
      style={replyGlowStyle(post.authorSide)}
    >
      <Avatar url={post.author.avatarUrl} name={post.author.displayName} size={28} />
      <View className="min-w-0 flex-1">
        <Meta
          items={[
            <Txt key="name" size={11} tone="ink" numberOfLines={1} auto>
              {post.author.displayName}
            </Txt>,
            sideLabel,
            timeAgo(post.createdAt),
          ]}
        />
        <Txt size={13} tone="ink2" className="mt-1 leading-[19px]" auto>
          {post.body}
        </Txt>
        {post.persuadedCount > 0 ? (
          <Txt size={11} tone="ink2" className="mt-1 tabular-nums">
            {post.persuadedCount.toLocaleString()} found this persuasive
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}
