import type { DebateDetail } from '@consensus/shared';
import { Text, useWindowDimensions, View } from 'react-native';
import { SplitBar } from '../../components/SplitBar';
import { countLabel, percentA } from '../../lib/format';
import { MindChangeCounter } from './MindChangeCounter';

type Props = { debate: DebateDetail };

const STACK_BELOW_WIDTH = 480;

export function HeroRow({ debate }: Props) {
  const { width } = useWindowDimensions();
  const { votesA, votesB, changesToA, changesToB } = debate.counts;
  const total = votesA + votesB;
  const pctA = percentA(votesA, votesB);
  const stacked = width < STACK_BELOW_WIDTH;
  return (
    <View className={stacked ? 'gap-3' : 'flex-row items-center gap-4'}>
      <View className={stacked ? 'gap-2' : 'flex-1 gap-2'}>
        <View className="flex-row justify-between gap-2">
          <View className="flex-1">
            {total > 0 && <Text className="text-2xl font-bold text-sideA">{pctA}%</Text>}
            <Text className="text-sm font-semibold text-fg" numberOfLines={2} style={{ writingDirection: 'auto' }}>
              {debate.sideALabel}
            </Text>
          </View>
          <View className="flex-1 items-end">
            {total > 0 && <Text className="text-2xl font-bold text-sideB">{100 - pctA}%</Text>}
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
        <Text className="text-xs text-muted">{total > 0 ? countLabel(total, 'vote', 'votes') : 'No votes yet'}</Text>
      </View>
      <MindChangeCounter
        toA={changesToA}
        toB={changesToB}
        labelA={debate.sideALabel}
        labelB={debate.sideBLabel}
        fullWidth={stacked}
      />
    </View>
  );
}
