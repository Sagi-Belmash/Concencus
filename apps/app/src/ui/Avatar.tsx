import { Image, View } from 'react-native';
import { Txt } from './Txt';

export type AvatarSize = 20 | 22 | 24 | 26 | 28 | 32 | 36 | 44 | 64;

// Spelled out: Tailwind only builds the class names it can see in the source.
// A picture is a rounded square; the corner grows with it.
const BOX: Record<AvatarSize, string> = {
  20: 'h-[20px] w-[20px] rounded-[7px]',
  22: 'h-[22px] w-[22px] rounded-[7px]',
  24: 'h-[24px] w-[24px] rounded-[8px]',
  26: 'h-[26px] w-[26px] rounded-[9px]',
  28: 'h-[28px] w-[28px] rounded-[10px]',
  32: 'h-[32px] w-[32px] rounded-[11px]',
  36: 'h-[36px] w-[36px] rounded-[12px]',
  44: 'h-[44px] w-[44px] rounded-[15px]',
  64: 'h-[64px] w-[64px] rounded-[22px]',
};
const INITIALS: Record<AvatarSize, 9 | 10 | 12 | 13 | 17 | 24> = {
  20: 9,
  22: 9,
  24: 9,
  26: 10,
  28: 10,
  32: 12,
  36: 13,
  44: 17,
  64: 24,
};

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

export interface AvatarProps {
  url?: string | null;
  /** Shown as initials when there is no picture. */
  name: string;
  size?: AvatarSize;
}

export function Avatar({ url, name, size = 26 }: AvatarProps) {
  const box = BOX[size];
  if (url) return <Image source={{ uri: url }} className={box} style={{ resizeMode: 'cover' }} accessible={false} />;
  return (
    <View className={`items-center justify-center bg-avatar ${box}`} accessible={false}>
      <Txt size={INITIALS[size]} weight="medium" tone="ink2">
        {initialsOf(name)}
      </Txt>
    </View>
  );
}
