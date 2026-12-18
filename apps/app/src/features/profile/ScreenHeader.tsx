import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { BackButton } from '../../components/BackButton';

type Props = { title: string; right?: ReactNode };

export function ScreenHeader({ title, right }: Props) {
  return (
    <View className="border-b border-border bg-bg">
      <View className="mx-auto w-full max-w-2xl flex-row items-center gap-2 px-4 py-2">
        <BackButton />
        <Text className="flex-1 text-lg font-semibold text-fg" numberOfLines={1} style={{ writingDirection: 'auto' }}>
          {title}
        </Text>
        {right}
      </View>
    </View>
  );
}
