import type { ProfileVote } from '@consensus/shared';
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SideBadge } from '../../components/SideBadge';

export function VotesList({ votes }: { votes: ProfileVote[] }) {
  if (votes.length === 0) return <Text className="text-sm text-muted">No votes yet.</Text>;
  return (
    <View className="gap-2">
      {votes.map((v) => (
        <Link key={v.debateId} href={`/d/${v.debateId}`} asChild>
          <Pressable className="gap-1.5 rounded-xl border border-border bg-bg p-3 active:bg-surface">
            <Text className="font-medium text-fg" style={{ writingDirection: 'auto' }} numberOfLines={2}>
              {v.debateTitle}
            </Text>
            <SideBadge side={v.side} label={v.sideLabel} />
          </Pressable>
        </Link>
      ))}
    </View>
  );
}
