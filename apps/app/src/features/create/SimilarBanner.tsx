import type { SimilarDebate } from '@consensus/shared';
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

type Props = { items: SimilarDebate[] };

export function SimilarBanner({ items }: Props) {
  const router = useRouter();
  if (items.length === 0) return null;
  return (
    <View className="gap-2 rounded-xl border border-primary bg-surface p-3">
      <Text className="text-sm font-semibold text-fg">Similar debate exists. Join that one instead?</Text>
      {items.slice(0, 3).map((d) => (
        <Pressable
          key={d.id}
          onPress={() => router.push(`/d/${d.id}`)}
          accessibilityRole="link"
          className="rounded-lg bg-bg px-3 py-2 active:bg-border"
        >
          <Text className="text-sm font-medium text-primary" style={{ writingDirection: 'auto' }}>
            {d.title}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
