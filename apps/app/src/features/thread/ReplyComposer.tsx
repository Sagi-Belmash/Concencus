import { Pressable, Text, View } from 'react-native';
import { useCreatePost } from '../../hooks/useCreatePost';
import { Composer } from '../debate/Composer';

type Props = { debateId: string; parentId: string; parentName: string; onDone: () => void };

export function ReplyComposer({ debateId, parentId, parentName, onDone }: Props) {
  const create = useCreatePost(debateId, parentId);
  const submit = async (body: string, imageKey?: string) => {
    await create.mutateAsync({ body, imageKey });
    onDone();
  };
  return (
    <View className="gap-2 rounded-2xl border border-border bg-surface p-3">
      <View className="flex-row items-center gap-2">
        <Text className="flex-1 text-sm text-muted" numberOfLines={1} style={{ writingDirection: 'auto' }}>
          Replying to {parentName}
        </Text>
        <Pressable onPress={onDone} accessibilityRole="button" accessibilityLabel="Cancel reply" hitSlop={8}>
          <Text className="text-base text-muted">✕</Text>
        </Pressable>
      </View>
      <Composer onSubmit={submit} placeholder="Write a reply…" submitLabel="Reply" />
    </View>
  );
}
