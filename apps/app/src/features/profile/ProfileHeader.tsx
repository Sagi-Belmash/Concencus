import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { LinkifiedText } from '../../components/LinkifiedText';
import { Avatar } from './Avatar';

type Props = {
  displayName: string;
  username: string;
  avatarUrl: string | null;
  bio: string | null;
  actions?: ReactNode;
};

export function ProfileHeader({ displayName, username, avatarUrl, bio, actions }: Props) {
  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-4">
        <Avatar name={displayName} url={avatarUrl} />
        <View className="flex-1">
          <Text className="text-xl font-bold text-fg" style={{ writingDirection: 'auto' }} numberOfLines={1}>
            {displayName}
          </Text>
          <Text className="text-muted">@{username}</Text>
        </View>
        {actions}
      </View>
      {bio ? <LinkifiedText className="text-fg">{bio}</LinkifiedText> : null}
    </View>
  );
}
