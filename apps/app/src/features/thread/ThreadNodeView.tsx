import type { DebateDetail } from '@consensus/shared';
import { MAX_REPLY_DEPTH } from '@consensus/shared';
import { router } from 'expo-router';
import { View } from 'react-native';
import { ActButton } from '../../ui/ActButton';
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

/** One reply and everything nested under it, each level a step further in. */
export function ThreadNodeView({ node, debate, canReply, replyingTo, onReply }: Props) {
  const { post, level, children } = node;
  const continues = level >= MAX_REPLY_DEPTH && post.replyCount > 0;
  const replying = replyingTo === post.id;

  return (
    // The rows butt together: the rhythm comes from the row's own padding only.
    <View className="flex-col">
      <View className="border-s-2 border-line py-[10px] ps-[14px]">
        <ArgumentCard
          post={post}
          debate={debate}
          variant="reply"
          onReply={canReply && !replying ? () => onReply(post.id) : undefined}
        />
        {continues ? (
          <ActButton
            icon="chevronRight"
            label="Continue this thread"
            className="mt-[10px]"
            onPress={() => router.push(`/d/${debate.id}/t/${post.id}`)}
          />
        ) : null}
        {replying ? (
          <View className="mt-2">
            <ReplyComposer debateId={debate.id} parentId={post.id} parentName={post.author.displayName} onDone={() => onReply(null)} />
          </View>
        ) : null}
      </View>
      {children.length > 0 ? (
        <View className="ms-[26px] flex-col">
          {children.map((child) => (
            <ThreadNodeView key={child.post.id} node={child} debate={debate} canReply={canReply} replyingTo={replyingTo} onReply={onReply} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
