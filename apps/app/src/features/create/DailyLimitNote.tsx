import { DAILY_DEBATE_LIMIT } from '@consensus/shared';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

type Props = { createdToday: number | undefined };

export function DailyLimitNote({ createdToday }: Props) {
  if (createdToday === undefined) return null;
  return (
    <Text className="text-sm text-muted">
      {createdToday} of {DAILY_DEBATE_LIMIT} debates today
    </Text>
  );
}

/** Shown instead of the form, so nobody fills it in only to be blocked at submit. */
export function DailyLimitReached() {
  return (
    <View className="items-center gap-3 rounded-2xl border border-border bg-bg p-6">
      <Text className="text-lg font-bold text-fg">That's {DAILY_DEBATE_LIMIT} debates today</Text>
      <Text className="text-center text-sm text-muted">
        You can start a new debate tomorrow. Meanwhile, jump into one that's already running.
      </Text>
      <Pressable onPress={() => router.replace('/')} accessibilityRole="button" className="rounded-xl bg-primary px-5 py-2.5">
        <Text className="font-semibold text-onPrimary">Browse debates</Text>
      </Pressable>
    </View>
  );
}
