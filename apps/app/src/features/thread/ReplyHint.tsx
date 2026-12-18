import type { DebateDetail } from '@consensus/shared';
import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';

/** Shown instead of Reply actions when the viewer can't reply. Null when they can. */
export function ReplyHint({ debate }: { debate: DebateDetail }) {
  if (debate.status === 'closed') {
    return <Text className="rounded-xl bg-surface p-3 text-center text-muted">This debate has ended.</Text>;
  }
  if (debate.status !== 'open') {
    return <Text className="rounded-xl bg-surface p-3 text-center text-muted">Replies are turned off here.</Text>;
  }
  if (debate.myStance !== null) return null;
  return (
    <Pressable onPress={() => router.push(`/d/${debate.id}`)} className="rounded-xl bg-surface p-3">
      <Text className="text-center text-primary">Pick a side on the debate page to reply →</Text>
    </Pressable>
  );
}
