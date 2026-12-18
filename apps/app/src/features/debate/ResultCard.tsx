import type { DebateDetail, DebateResult } from '@consensus/shared';
import { Text, View } from 'react-native';
import { SplitBar } from '../../components/SplitBar';
import { percentA } from '../../lib/format';
import { ArgumentCard } from './ArgumentCard';

type Props = { debate: DebateDetail; result: DebateResult };

export function ResultCard({ debate, result }: Props) {
  const pctA = percentA(result.votesA, result.votesB);
  const winner =
    result.winner === 'tie'
      ? "It's a tie"
      : `${result.winner === 'A' ? debate.sideALabel : debate.sideBLabel} wins`;
  const winnerColor = result.winner === 'A' ? 'text-sideA' : result.winner === 'B' ? 'text-sideB' : 'text-fg';
  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <Text className="text-xs font-semibold uppercase text-muted">Final result</Text>
      <Text className={`text-2xl font-extrabold ${winnerColor}`} style={{ writingDirection: 'auto' }}>
        {winner}
      </Text>
      <SplitBar votesA={result.votesA} votesB={result.votesB} />
      <View className="flex-row justify-between">
        <Text className="text-sm text-sideA">
          {pctA}% · {result.votesA} votes
        </Text>
        <Text className="text-sm text-sideB">
          {100 - pctA}% · {result.votesB} votes
        </Text>
      </View>
      <Text className="text-base font-semibold text-primary">
        {result.mindsChanged} {result.mindsChanged === 1 ? 'mind' : 'minds'} changed
      </Text>
      {result.mostPersuasive && (
        <View className="gap-2">
          <Text className="text-sm font-semibold text-fg">Most persuasive argument</Text>
          <ArgumentCard post={result.mostPersuasive} debate={debate} />
        </View>
      )}
    </View>
  );
}
