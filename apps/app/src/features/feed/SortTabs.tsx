import { FEED_SORTS, type FeedSort } from '@consensus/shared';
import { Pressable, Text, View } from 'react-native';

const LABELS: Record<FeedSort, string> = { trending: 'Trending', new: 'New', top: 'Top' };

type Props = { value: FeedSort; onChange: (sort: FeedSort) => void };

export function SortTabs({ value, onChange }: Props) {
  return (
    <View className="flex-row gap-1 rounded-xl bg-surface p-1" accessibilityRole="tablist">
      {FEED_SORTS.map((s) => {
        const active = s === value;
        return (
          <Pressable
            key={s}
            onPress={() => onChange(s)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className={`flex-1 items-center rounded-lg py-2 ${active ? 'bg-bg' : ''}`}
          >
            <Text className={`text-sm font-semibold ${active ? 'text-fg' : 'text-muted'}`}>{LABELS[s]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
