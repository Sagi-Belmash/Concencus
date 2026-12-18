import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { I18nManager, Pressable, Text, View } from 'react-native';

type Props = { title: string; right?: ReactNode };

export function ScreenHeader({ title, right }: Props) {
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <View className="flex-row items-center gap-2 border-b border-border bg-bg px-2 py-2">
      <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Back" className="px-2 py-1">
        <Text className="text-2xl text-fg">{I18nManager.isRTL ? '›' : '‹'}</Text>
      </Pressable>
      <Text className="flex-1 text-lg font-semibold text-fg" numberOfLines={1} style={{ writingDirection: 'auto' }}>
        {title}
      </Text>
      {right}
    </View>
  );
}
