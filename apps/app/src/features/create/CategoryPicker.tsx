import type { Category } from '@consensus/shared';
import { Pressable, Text, View } from 'react-native';

type Props = { categories: Category[]; value: number | undefined; onChange: (id: number) => void; error?: string };

export function CategoryPicker({ categories, value, onChange, error }: Props) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-semibold text-fg">Category</Text>
      <View className="flex-row flex-wrap gap-2">
        {categories.map((c) => {
          const active = c.id === value;
          return (
            <Pressable
              key={c.id}
              onPress={() => onChange(c.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              className={`rounded-full border px-3 py-1.5 ${active ? 'border-primary bg-primary' : 'border-border bg-bg'}`}
            >
              <Text className={`text-sm font-medium ${active ? 'text-onPrimary' : 'text-fg'}`}>{c.name}</Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
    </View>
  );
}
