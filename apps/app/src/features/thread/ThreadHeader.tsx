import type { DebateDetail } from '@consensus/shared';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { BackButton } from '../../components/BackButton';
import { SplitBar } from '../../components/SplitBar';
import { percentA } from '../../lib/format';

type Props = { debateId: string; debate: DebateDetail | undefined };

export function ThreadHeader({ debateId, debate }: Props) {
  const votes = debate ? debate.counts.votesA + debate.counts.votesB : 0;
  const pct = debate ? percentA(debate.counts.votesA, debate.counts.votesB) : 50;
  return (
    <View className="border-b border-border bg-bg">
      <View className="mx-auto w-full max-w-2xl gap-2 px-4 pb-3 pt-2">
        <View className="flex-row items-center gap-2">
          <BackButton fallback={`/d/${debateId}`} />
          <Pressable
            onPress={() => router.push(`/d/${debateId}`)}
            accessibilityRole="link"
            className="flex-1"
            disabled={!debate}
          >
            <Text className="text-xs uppercase tracking-wide text-muted">Thread in</Text>
            <Text className="text-base font-semibold text-fg" numberOfLines={1} style={{ writingDirection: 'auto' }}>
              {debate?.title ?? '…'}
            </Text>
          </Pressable>
        </View>
        {debate ? (
          <View className="gap-1">
            <SplitBar votesA={debate.counts.votesA} votesB={debate.counts.votesB} className="h-2" />
            {votes === 0 ? (
              <Text className="text-xs text-muted">No votes yet</Text>
            ) : (
              <View className="flex-row justify-between gap-3">
                <Text
                  className="flex-shrink text-xs font-semibold text-sideA"
                  numberOfLines={1}
                  style={{ writingDirection: 'auto' }}
                >
                  {debate.sideALabel} {pct}%
                </Text>
                <Text
                  className="flex-shrink text-end text-xs font-semibold text-sideB"
                  numberOfLines={1}
                  style={{ writingDirection: 'auto' }}
                >
                  {100 - pct}% {debate.sideBLabel}
                </Text>
              </View>
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
}
