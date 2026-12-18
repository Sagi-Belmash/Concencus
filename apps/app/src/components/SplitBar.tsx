import { View } from 'react-native';

type Props = { votesA: number; votesB: number; className?: string };

/** Interim split bar until packages/ui ships the animated one. */
export function SplitBar({ votesA, votesB, className }: Props) {
  const total = votesA + votesB;
  const pctA = total === 0 ? 50 : (votesA / total) * 100;
  return (
    <View className={`h-3 flex-row overflow-hidden rounded-full bg-border ${className ?? ''}`}>
      <View className="bg-sideA" style={{ width: `${pctA}%` }} />
      <View className="flex-1 bg-sideB" />
    </View>
  );
}
