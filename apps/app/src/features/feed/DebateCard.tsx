import type { DebateSummary } from '@consensus/shared';
import { Pressable, Text, View } from 'react-native';
import { SplitBar } from '../../components/SplitBar';
import { hashtag } from '../../lib/hashtag';
import { compactNumber, netMindShift, percentA, timeAgo } from '../../lib/format';
import { statusLabel } from '../../lib/status';

type Props = { debate: DebateSummary; onPress?: () => void };

export function DebateCard({ debate, onPress }: Props) {
  const { counts } = debate;
  const votes = counts.votesA + counts.votesB;
  const pctA = percentA(counts.votesA, counts.votesB);
  const shift = netMindShift(counts.changesToA, counts.changesToB);
  const shiftLabel = shift.toward === 'A' ? debate.sideALabel : debate.sideBLabel;
  const shiftColor = shift.toward === 'A' ? 'text-sideA' : shift.toward === 'B' ? 'text-sideB' : 'text-muted';
  const status = statusLabel(debate);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      className="gap-3 rounded-2xl border border-border bg-bg p-4 active:bg-surface"
    >
      <View className="flex-row items-center gap-2">
        {debate.category ? (
          <Text className="text-xs font-semibold text-primary">{hashtag(debate.category.name)}</Text>
        ) : null}
        <Text className="text-xs text-muted">· {timeAgo(debate.createdAt)}</Text>
        <View className="flex-1" />
        {status ? (
          <Text className={`text-xs font-semibold ${status === 'Closed' ? 'text-danger' : 'text-muted'}`}>
            {status}
          </Text>
        ) : null}
      </View>

      <Text className="text-lg font-bold text-fg" style={{ writingDirection: 'auto' }}>
        {debate.title}
      </Text>

      <View className="gap-1.5">
        <View className="flex-row justify-between gap-3">
          <Text className="flex-1 text-sm font-semibold text-sideA" numberOfLines={1} style={{ writingDirection: 'auto' }}>
            {debate.sideALabel} · {pctA}%
          </Text>
          <Text
            className="flex-1 text-end text-sm font-semibold text-sideB"
            numberOfLines={1}
            style={{ writingDirection: 'auto' }}
          >
            {100 - pctA}% · {debate.sideBLabel}
          </Text>
        </View>
        <SplitBar votesA={counts.votesA} votesB={counts.votesB} />
      </View>

      <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1">
        <Text className={`text-base font-extrabold ${shiftColor}`} numberOfLines={1} style={{ writingDirection: 'auto' }}>
          {shift.toward
            ? `${compactNumber(shift.net)} ${shift.net === 1 ? 'mind changer' : 'mind changers'} toward ${shiftLabel}`
            : 'No net mind change'}
        </Text>
        <Text className="text-sm text-muted">{compactNumber(votes)} votes</Text>
        <Text className="text-sm text-muted">{compactNumber(counts.argumentCount)} arguments</Text>
      </View>
    </Pressable>
  );
}
