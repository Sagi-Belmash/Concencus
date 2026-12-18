import type { Argument, DebateDetail } from '@consensus/shared';
import { Pressable, Text, View } from 'react-native';
import { ArgumentCard } from '../debate/ArgumentCard';
import { ReplyComposer } from './ReplyComposer';

type Props = {
  post: Argument;
  debate: DebateDetail;
  canReply: boolean;
  replyingTo: string | null;
  onReply: (id: string | null) => void;
};

export function ThreadRoot({ post, debate, canReply, replyingTo, onReply }: Props) {
  const replying = replyingTo === post.id;
  return (
    <View className="gap-2">
      <ArgumentCard post={post} debate={debate} showReplyLink={false} />
      {replying ? (
        <ReplyComposer
          debateId={debate.id}
          parentId={post.id}
          parentName={post.author.displayName}
          onDone={() => onReply(null)}
        />
      ) : canReply ? (
        <Pressable
          onPress={() => onReply(post.id)}
          accessibilityRole="button"
          className="items-center rounded-full bg-primary py-2"
        >
          <Text className="font-semibold text-onPrimary">Reply to this</Text>
        </Pressable>
      ) : null}
      <Text className="pt-2 text-xs font-semibold uppercase tracking-wide text-muted">
        {post.replyCount} {post.replyCount === 1 ? 'reply' : 'replies'}
      </Text>
    </View>
  );
}
