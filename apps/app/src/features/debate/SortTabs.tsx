import type { ArgumentSort } from '@consensus/shared';
import { ARGUMENT_SORTS } from '@consensus/shared';
import { Pressable, Text, View } from 'react-native';

const LABELS: Record<ArgumentSort, string> = { top: 'Top', new: 'New', persuasive: 'Persuasive' };

type Props = { value: ArgumentSort; onChange: (s: ArgumentSort) => void };

export function SortTabs({ value, onChange }: Props) {
  return (
    <View className="flex-row gap-1">
      {ARGUMENT_SORTS.map((s) => (
        <Pressable
          key={s}
          accessibilityRole="tab"
          accessibilityState={{ selected: s === value }}
          onPress={() => onChange(s)}
          className={`rounded-full px-3 py-1 ${s === value ? 'bg-fg' : 'bg-surface'}`}
        >
          <Text className={`text-xs font-semibold ${s === value ? 'text-bg' : 'text-muted'}`}>{LABELS[s]}</Text>
        </Pressable>
      ))}
    </View>
  );
}
