import { View } from 'react-native';
import { Txt } from '../../ui/Txt';
import { blurStyle } from '../../ui/webStyles';
import { HiddenReply } from './HiddenReply';

/** The shape of three replies, unreadable on purpose, with the reason over them. */
export function HiddenReplies({ argumentCount }: { argumentCount: number }) {
  return (
    <View className="relative min-h-[300px] flex-1">
      <View className="flex-col gap-[14px]" style={[blurStyle(5), { opacity: 0.3 }]} accessible={false} pointerEvents="none">
        <HiddenReply side="A" />
        <HiddenReply side="B" />
        <HiddenReply side="A" />
      </View>
      <View className="absolute inset-0 items-center justify-center gap-[10px] px-2">
        <Txt size={14} weight="semibold" tone="ink">
          Answer first
        </Txt>
        <Txt size={12} tone="ink2" className="max-w-[260px] text-center leading-[18px]">
          {argumentCount > 0
            ? `Pick a side and all ${argumentCount} arguments open up. They stay hidden so nobody answers with the room.`
            : 'Pick a side to open the debate. Arguments stay hidden until you do, so nobody answers with the room.'}
        </Txt>
      </View>
    </View>
  );
}
