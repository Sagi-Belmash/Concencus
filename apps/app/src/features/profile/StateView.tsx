import { ActivityIndicator, Pressable, Text, View } from 'react-native';

type Props = { loading?: boolean; message?: string; onRetry?: () => void };

export function StateView({ loading, message, onRetry }: Props) {
  return (
    <View className="flex-1 items-center justify-center gap-3 bg-bg p-6">
      {loading ? <ActivityIndicator /> : <Text className="text-center text-muted">{message}</Text>}
      {onRetry && !loading ? (
        <Pressable onPress={onRetry} className="rounded-full bg-primary px-4 py-2">
          <Text className="font-semibold text-onPrimary">Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
