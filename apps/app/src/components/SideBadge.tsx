import type { Side } from '@consensus/shared';
import { Text, View } from 'react-native';

type Props = { side: Side; label: string };

export function SideBadge({ side, label }: Props) {
  const box = side === 'A' ? 'bg-sideAMuted' : 'bg-sideBMuted';
  const text = side === 'A' ? 'text-sideA' : 'text-sideB';
  return (
    <View className={`self-start rounded-full px-2 py-0.5 ${box}`}>
      <Text className={`text-xs font-semibold ${text}`} numberOfLines={1} style={{ writingDirection: 'auto' }}>
        {label}
      </Text>
    </View>
  );
}
