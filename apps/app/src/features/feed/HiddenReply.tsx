import type { Side } from '@consensus/shared';
import { View } from 'react-native';
import { replyGlowStyle } from '../../ui/webStyles';

/** One reply nobody can read yet: a picture's place, a name, and lines where the words go. */
export function HiddenReply({ side }: { side: Side }) {
  return (
    <View className="flex-row gap-[10px] rounded-[12px] px-3 py-[10px]" style={replyGlowStyle(side)}>
      <View className="h-[28px] w-[28px] shrink-0 rounded-[10px] bg-avatar" />
      <View className="flex-1 gap-1">
        <View className="h-[11px] w-[46%] rounded-[4px] bg-avatar" />
        <View className="h-[13px] w-full rounded-[4px] bg-avatar" />
        <View className="h-[13px] w-[84%] rounded-[4px] bg-avatar" />
        <View className="h-[11px] w-[38%] rounded-[4px] bg-avatar" />
      </View>
    </View>
  );
}
