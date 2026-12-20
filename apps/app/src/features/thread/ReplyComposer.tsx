import { View } from 'react-native';
import { useCreatePost } from '../../hooks/useCreatePost';
import { toast } from '../../ui/Toast';
import { IconButton } from '../../ui/IconButton';
import { Txt } from '../../ui/Txt';
import { Composer } from '../debate/Composer';

type Props = {
  debateId: string;
  parentId: string;
  parentName: string;
  onDone: () => void;
  placeholder?: string;
  /** Shows "Replying to …" with a way to cancel. Off for the box at the foot of a thread. */
  titled?: boolean;
};

/** A reply to one post. */
export function ReplyComposer({ debateId, parentId, parentName, onDone, placeholder = 'Write a reply…', titled = true }: Props) {
  const create = useCreatePost(debateId, parentId);
  const submit = async (body: string, imageKey?: string) => {
    await create.mutateAsync({ body, imageKey });
    toast('Reply posted.');
    onDone();
  };

  return (
    <View className="flex-col gap-2">
      {titled ? (
        <View className="flex-row items-center gap-2">
          <Txt size={11} tone="ink3" auto numberOfLines={1} className="flex-1">
            Replying to {parentName}
          </Txt>
          <IconButton icon="close" label="Cancel reply" size={30} look="ghost" onPress={onDone} />
        </View>
      ) : null}
      <Composer onSubmit={submit} placeholder={placeholder} submitLabel="Reply" />
    </View>
  );
}
