import type { ReactNode } from 'react';
import { View } from 'react-native';
import { LinkifiedText } from '../../components/LinkifiedText';
import { Avatar } from '../../ui/Avatar';
import { Txt } from '../../ui/Txt';

type Props = {
  displayName: string;
  username: string;
  avatarUrl: string | null;
  bio: string | null;
  /** "March 2026". */
  joined: string;
  actions?: ReactNode;
};

/** Who this is: the picture, the name, what they say of themselves, and since when. */
export function ProfileHeader({ displayName, username, avatarUrl, bio, joined, actions }: Props) {
  return (
    <View className="flex-row flex-wrap items-start gap-[18px]">
      <Avatar url={avatarUrl} name={displayName} size={64} />
      <View className="min-w-0 flex-[1_1_240px]">
        <Txt size={22} weight="semibold" tone="ink" auto numberOfLines={1} className="tracking-[-0.015em]">
          {displayName}
        </Txt>
        <Txt size={13} tone="ink3" auto numberOfLines={1}>
          @{username}
        </Txt>
        {bio ? <LinkifiedText className="mt-[7px] max-w-[520px] text-14 leading-[22px] text-ink2">{bio}</LinkifiedText> : null}
        <Txt size={11} tone="ink3" className="mt-[9px]">
          Joined {joined}
        </Txt>
      </View>
      {actions ? <View className="flex-row flex-wrap gap-2">{actions}</View> : null}
    </View>
  );
}
