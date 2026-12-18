import type { DebateDetail } from '@consensus/shared';
import { router } from 'expo-router';
import { I18nManager, Pressable, Text, View } from 'react-native';
import { SplitBar } from '../../components/SplitBar';
import { percentA } from '../../lib/format';

type Props = { debateId: string; debate: DebateDetail | undefined };

export function ThreadHeader({ debateId, debate }: Props) {
  const back = () => (router.canGoBack() ? router.back() : router.replace(`/d/${debateId}`));
  const pct = debate ? percentA(debate.counts.votesA, debate.counts.votesB) : 50;
  return (
    <View className="gap-2 border-b border-border bg-bg px-2 pb-3 pt-2">
      <View className="flex-row items-center gap-2">
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Back" className="px-2 py-1">
          <Text className="text-2xl text-fg">{I18nManager.isRTL ? '›' : '‹'}</Text>
        </Pressable>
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
        <View className="gap-1 px-2">
          <SplitBar votesA={debate.counts.votesA} votesB={debate.counts.votesB} className="h-2" />
          <View className="flex-row justify-between">
            <Text className="text-xs font-semibold text-sideA" numberOfLines={1}>
              {debate.sideALabel} {pct}%
            </Text>
            <Text className="text-xs font-semibold text-sideB" numberOfLines={1}>
              {100 - pct}% {debate.sideBLabel}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}
