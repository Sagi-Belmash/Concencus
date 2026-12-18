import type { DebateDetail } from '@consensus/shared';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export function mustVoteToRead(debate: DebateDetail): boolean {
  return debate.status === 'open' && debate.myStance === null;
}

type Props = { debate: DebateDetail; linkToDebate?: boolean };

export function VoteToReadGate({ debate, linkToDebate = false }: Props) {
  return (
    <View className="items-center gap-2 rounded-2xl border border-border bg-bg p-6">
      <Text className="text-center text-lg font-bold text-fg">Pick a side to see the arguments</Text>
      <Text className="text-center text-sm text-muted">
        Vote first, then read the other side. If an argument changes your mind, you can switch.
      </Text>
      {linkToDebate && (
        <Pressable onPress={() => router.push(`/d/${debate.id}`)} accessibilityRole="link">
          <Text className="pt-1 font-semibold text-primary">Go vote →</Text>
        </Pressable>
      )}
    </View>
  );
}
