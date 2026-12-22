import type { BlockedUser } from '@consensus/shared';
import { View } from 'react-native';
import { errorText } from '../../api/errors';
import { useBlock } from '../../hooks/useBlock';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Txt } from '../../ui/Txt';

/** Settings: everyone this account has blocked, each with the way back. */
export function BlockedUsersList({ users }: { users: BlockedUser[] }) {
  const block = useBlock();
  if (users.length === 0) {
    return (
      <Txt size={13} tone="ink3" className="mt-2.5">
        You haven&apos;t blocked anyone.
      </Txt>
    );
  }
  return (
    <View className="mt-2.5">
      {users.map((u) => (
        <View key={u.id} className="flex-row items-center gap-[10px] py-[10px]">
          <Avatar url={u.avatarUrl} name={u.displayName} size={26} />
          <Txt size={13} tone="ink" auto numberOfLines={1} className="min-w-0 flex-1">
            {u.displayName}
          </Txt>
          <Button
            label="Unblock"
            variant="outline"
            size="sm"
            align="center"
            onPress={() => block.mutate({ user: u, blocked: false })}
          />
        </View>
      ))}
      <Txt size={12} tone="ink3" auto className="mt-1.5 leading-[18px]">
        Blocked people cannot reply to you, and their posts are hidden from your reading.
      </Txt>
      {block.isError ? (
        <Txt size={12} tone="danger" auto className="mt-2">
          {errorText(block.error)}
        </Txt>
      ) : null}
    </View>
  );
}
