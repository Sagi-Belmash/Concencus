import type { BlockedUser } from '@consensus/shared';
import { Pressable, Text, View } from 'react-native';
import { errorText } from '../../api/errors';
import { useBlock } from '../../hooks/useBlock';
import { Avatar } from '../profile/Avatar';

export function BlockedUsersList({ users }: { users: BlockedUser[] }) {
  const block = useBlock();
  if (users.length === 0) return <Text className="text-sm text-muted">You haven&apos;t blocked anyone.</Text>;
  return (
    <View className="gap-2">
      {users.map((u) => (
        <View key={u.id} className="flex-row items-center gap-3 rounded-xl border border-border bg-bg p-3">
          <Avatar name={u.displayName} url={u.avatarUrl} size={36} />
          <View className="flex-1">
            <Text className="font-medium text-fg" style={{ writingDirection: 'auto' }} numberOfLines={1}>
              {u.displayName}
            </Text>
            <Text className="text-sm text-muted">@{u.username}</Text>
          </View>
          <Pressable
            onPress={() => block.mutate({ user: u, blocked: false })}
            className="rounded-full border border-border px-3 py-1.5"
          >
            <Text className="text-sm font-semibold text-fg">Unblock</Text>
          </Pressable>
        </View>
      ))}
      {block.isError ? <Text className="text-sm text-danger">{errorText(block.error)}</Text> : null}
    </View>
  );
}
