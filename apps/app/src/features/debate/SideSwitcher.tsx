import type { DebateDetail, Side } from '@consensus/shared';
import { Pressable, Text, View } from 'react-native';

type Props = { debate: DebateDetail; value: Side; onChange: (s: Side) => void };

export function SideSwitcher({ debate, value, onChange }: Props) {
  const tab = (side: Side, label: string) => {
    const active = side === value;
    const activeBox = side === 'A' ? 'bg-sideA' : 'bg-sideB';
    return (
      <Pressable
        key={side}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={() => onChange(side)}
        className={`flex-1 items-center rounded-xl px-3 py-2 ${active ? activeBox : 'bg-surface'}`}
      >
        <Text
          className={`font-semibold ${active ? 'text-onPrimary' : 'text-muted'}`}
          numberOfLines={1}
          style={{ writingDirection: 'auto' }}
        >
          {label}
          {debate.myStance === side ? ' (you)' : ''}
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
