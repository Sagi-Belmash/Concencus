import type { DebateSummary } from '@consensus/shared';
import { Pressable, Text, View } from 'react-native';
import { SplitBar } from '../../components/SplitBar';
import { TagChip } from '../../components/TagChip';
import { hashtag } from '../../lib/hashtag';
import { countLabel, netMindShift, percentA, timeAgo } from '../../lib/format';
import { statusLabel } from '../../lib/status';

const CARD_TAGS = 3;

type Props = { debate: DebateSummary; onPress?: () => void; onTagPress?: (tag: string) => void };

export function DebateCard({ debate, onPress, onTagPress }: Props) {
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
      <View className="flex-row items-start gap-2">
        <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
          {debate.category ? (
            <Text className="text-xs font-semibold text-primary">{hashtag(debate.category.name)}</Text>
          ) : null}
          {debate.tags.slice(0, CARD_TAGS).map((t) => (
            <TagChip key={t} tag={t} onPress={onTagPress ? () => onTagPress(t) : undefined} />
          ))}
          {debate.tags.length > CARD_TAGS ? (
            <Text className="text-xs text-muted">+{debate.tags.length - CARD_TAGS}</Text>
          ) : null}
          <Text className="text-xs text-muted">
            {debate.category || debate.tags.length ? '· ' : ''}
            {timeAgo(debate.createdAt)}
          </Text>
        </View>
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
          <View className="flex-1 flex-row items-center gap-1">
            <Text className="flex-shrink text-sm font-semibold text-sideA" numberOfLines={1} style={{ writingDirection: 'auto' }}>
              {debate.sideALabel}
            </Text>
            {votes > 0 && <Text className="flex-shrink-0 text-sm font-bold text-sideA">{pctA}%</Text>}
          </View>
          <View className="flex-1 flex-row items-center justify-end gap-1">
            {votes > 0 && <Text className="flex-shrink-0 text-sm font-bold text-sideB">{100 - pctA}%</Text>}
            <Text className="flex-shrink text-end text-sm font-semibold text-sideB" numberOfLines={1} style={{ writingDirection: 'auto' }}>
              {debate.sideBLabel}
            </Text>
          </View>
        </View>
        <SplitBar votesA={counts.votesA} votesB={counts.votesB} />
      </View>

      <View className="gap-1">
        <Text className={`text-base font-extrabold ${shiftColor}`} numberOfLines={2} style={{ writingDirection: 'auto' }}>
          {shift.toward
            ? `${countLabel(shift.net, 'mind changer', 'mind changers')} toward ${shiftLabel}`
            : 'No net mind change'}
        </Text>
        <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1">
          <Text className="text-sm text-muted">{votes > 0 ? countLabel(votes, 'vote', 'votes') : 'No votes yet'}</Text>
          <Text className="text-sm text-muted">{countLabel(counts.argumentCount, 'argument', 'arguments')}</Text>
        </View>
      </View>
    </Pressable>
  );
}
