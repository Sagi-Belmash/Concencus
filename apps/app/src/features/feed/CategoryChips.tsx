import type { Category } from '@consensus/shared';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { hashtag } from '../../lib/hashtag';

type Props = {
  categories: Category[];
  value: string | null;
  onChange: (slug: string | null) => void;
};

export function CategoryChips({ categories, value, onChange }: Props) {
  const chips: { slug: string | null; name: string }[] = [{ slug: null, name: 'All' }, ...categories];
  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 py-1 pe-8">
        {chips.map((c) => {
          const active = c.slug === value;
          return (
            <Pressable
              key={c.slug ?? 'all'}
              onPress={() => onChange(c.slug)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              className={`rounded-full border px-3 py-1.5 ${active ? 'border-primary bg-primary' : 'border-border bg-bg'}`}
            >
              <Text className={`text-sm font-medium ${active ? 'text-onPrimary' : 'text-fg'}`}>{c.slug === null ? c.name : hashtag(c.name)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {/* Scroll hint: the last chips fade into the feed background. */}
      <View style={{ pointerEvents: 'none' }} className="absolute bottom-0 end-0 top-0 w-8 flex-row">
        <View className="flex-1 bg-surface/20" />
        <View className="flex-1 bg-surface/50" />
        <View className="flex-1 bg-surface/80" />
      </View>
    </View>
  );
}

