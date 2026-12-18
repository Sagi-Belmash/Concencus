import { ActivityIndicator, Pressable, Text, View } from 'react-native';

type Props = { loading?: boolean; title?: string; body?: string; actionLabel?: string; onAction?: () => void };

export function StateMessage({ loading, title, body, actionLabel, onAction }: Props) {
  return (
    <View className="items-center gap-2 px-6 py-16">
      {loading ? <ActivityIndicator /> : null}
      {title ? <Text className="text-center text-base font-semibold text-fg">{title}</Text> : null}
      {body ? <Text className="text-center text-sm text-muted">{body}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" className="mt-2 rounded-xl bg-primary px-4 py-2">
          <Text className="font-semibold text-onPrimary">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
