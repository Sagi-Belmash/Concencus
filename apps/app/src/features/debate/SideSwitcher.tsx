import type { DebateDetail, Side } from '@consensus/shared';
import { Pressable, Text, View } from 'react-native';

type Props = { debate: DebateDetail; value: Side; onChange: (s: Side) => void };

export function SideSwitcher({ debate, value, onChange }: Props) {
  const tab = (side: Side, label: string) => {
    const active = side === value;
    const activeBox = side === 'A' ? 'bg-sideA' : 'bg-sideB';
    const dot = side === 'A' ? 'bg-sideA' : 'bg-sideB';
    const mine = debate.myStance === side;
    return (
      <Pressable
        key={side}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={mine ? `${label}, your side` : label}
        onPress={() => onChange(side)}
        className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-3 py-2 ${
          active ? activeBox : 'border border-border bg-bg'
        }`}
      >
        {mine && <View className={`h-2 w-2 rounded-full ${active ? 'bg-onPrimary' : dot}`} />}
        <Text
          className={`flex-shrink font-semibold ${active ? 'text-onPrimary' : 'text-muted'}`}
          numberOfLines={1}
          style={{ writingDirection: 'auto' }}
        >
          {label}
        </Text>
      </Pressable>
    );
  };
  return (
    <View className="flex-row gap-2">
      {tab('A', debate.sideALabel)}
      {tab('B', debate.sideBLabel)}
    </View>
  );
}
