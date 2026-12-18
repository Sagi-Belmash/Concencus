import type { DebateDetail } from '@consensus/shared';
import { MAX_REPLY_DEPTH } from '@consensus/shared';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { ArgumentCard } from '../debate/ArgumentCard';
import type { ThreadNode } from './buildThread';
import { ReplyComposer } from './ReplyComposer';

type Props = {
  node: ThreadNode;
  debate: DebateDetail;
  canReply: boolean;
  replyingTo: string | null;
  onReply: (id: string | null) => void;
};

export function ThreadNodeView({ node, debate, canReply, replyingTo, onReply }: Props) {
  const { post, level, children } = node;
  const continues = level >= MAX_REPLY_DEPTH && post.replyCount > 0;
  const rule = post.authorSide === 'A' ? 'bg-sideAMuted' : 'bg-sideBMuted';
  return (
    <View className="gap-2">
      <ArgumentCard post={post} debate={debate} showReplyLink={false} />
      <View className="flex-row gap-4 ps-3">
        {canReply && replyingTo !== post.id ? (
          <Pressable onPress={() => onReply(post.id)} accessibilityRole="button">
            <Text className="text-sm font-semibold text-primary">Reply</Text>
          </Pressable>
        ) : null}
        {continues ? (
          <Pressable onPress={() => router.push(`/d/${debate.id}/t/${post.id}`)} accessibilityRole="link">
            <Text className="text-sm font-semibold text-primary">Continue thread →</Text>
          </Pressable>
        ) : null}
      </View>
      {replyingTo === post.id ? (
        <ReplyComposer
          debateId={debate.id}
          parentId={post.id}
          parentName={post.author.displayName}
          onDone={() => onReply(null)}
        />
      ) : null}
      {children.length > 0 ? (
        <View className="flex-row gap-3 ps-2">
          <View className={`w-0.5 rounded-full ${rule}`} />
          <View className="flex-1 gap-3">
            {children.map((child) => (
              <ThreadNodeView
                key={child.post.id}
                node={child}
                debate={debate}
                canReply={canReply}
                replyingTo={replyingTo}
                onReply={onReply}
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
