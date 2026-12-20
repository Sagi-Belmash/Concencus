import type { Argument, DebateDetail } from '@consensus/shared';
import { View } from 'react-native';
import { ArgumentCard } from '../debate/ArgumentCard';
import { ReplyComposer } from './ReplyComposer';

type Props = {
  post: Argument;
  debate: DebateDetail;
  replyingTo: string | null;
  onReply: (id: string | null) => void;
};

/** The argument a thread hangs from, at the top of its page. */
export function ThreadRoot({ post, debate, replyingTo, onReply }: Props) {
  return (
    <View className="flex-col gap-3">
      <ArgumentCard post={post} debate={debate} variant="root" />
      {replyingTo === post.id ? (
        <ReplyComposer debateId={debate.id} parentId={post.id} parentName={post.author.displayName} onDone={() => onReply(null)} />
      ) : null}
    </View>
  );
}
