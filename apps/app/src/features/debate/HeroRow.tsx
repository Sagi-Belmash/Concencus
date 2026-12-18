import type { DebateDetail } from '@consensus/shared';
import { Text, View } from 'react-native';
import { SplitBar } from '../../components/SplitBar';
import { compactNumber, percentA } from '../../lib/format';
import { MindChangeCounter } from './MindChangeCounter';

type Props = { debate: DebateDetail };

export function HeroRow({ debate }: Props) {
  const { votesA, votesB, changesToA, changesToB } = debate.counts;
  const pctA = percentA(votesA, votesB);
  return (
    <View className="flex-row items-center gap-4">
      <View className="flex-1 gap-2">
        <View className="flex-row justify-between gap-2">
          <View className="flex-1">
            <Text className="text-2xl font-bold text-sideA">{pctA}%</Text>
            <Text className="text-sm font-semibold text-fg" numberOfLines={2} style={{ writingDirection: 'auto' }}>
              {debate.sideALabel}
            </Text>
          </View>
          <View className="flex-1 items-end">
            <Text className="text-2xl font-bold text-sideB">{100 - pctA}%</Text>
            <Text
              className="text-end text-sm font-semibold text-fg"
              numberOfLines={2}
              style={{ writingDirection: 'auto' }}
            >
              {debate.sideBLabel}
            </Text>
          </View>
        </View>
        <SplitBar votesA={votesA} votesB={votesB} />
        <Text className="text-xs text-muted">{compactNumber(votesA + votesB)} votes</Text>
      </View>
      <MindChangeCounter
        total={debate.mindsChanged}
        toA={changesToA}
        toB={changesToB}
        labelA={debate.sideALabel}
        labelB={debate.sideBLabel}
      />
    </View>
  );
}
