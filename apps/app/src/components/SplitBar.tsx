import { View } from 'react-native';

type Props = { votesA: number; votesB: number; className?: string };

/** Interim split bar until packages/ui ships the animated one. No votes = neutral bar, not 50/50. */
export function SplitBar({ votesA, votesB, className }: Props) {
  const total = votesA + votesB;
  return (
    <View className={`h-3 flex-row overflow-hidden rounded-full bg-border ${className ?? ''}`}>
      {total > 0 && (
        <>
          <View className="bg-sideA" style={{ width: `${(votesA / total) * 100}%` }} />
          <View className="flex-1 bg-sideB" />
        </>
      )}
    </View>
  );
}
