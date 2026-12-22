import { View } from 'react-native';

/** One column of the arguments that are not being shown: a heading and two empty cards, marked by their side's dot. */
export function GateColumn({ side }: { side: 'A' | 'B' }) {
  const dot = side === 'A' ? 'bg-sideA' : 'bg-sideB';
  return (
    <View className="min-w-0 flex-1 flex-col gap-3">
      <View className="flex-row items-center gap-[9px]">
        <View className="h-[22px] w-[86px] flex-row items-center gap-[6px] rounded-[7px] bg-raised ps-[9px]">
          <View className={`h-[7px] w-[7px] rounded-[3px] ${dot}`} />
        </View>
        <View className="h-[11px] w-[70px] rounded-[4px] bg-raised" />
      </View>
      {[0, 1].map((i) => (
        // Shaped like the argument it stands in for, which is marked by its corner light rather than an edge.
        <View key={i} className="gap-[10px] rounded-[14px] border border-line bg-card p-4">
          <View className="flex-row items-center gap-[9px]">
            <View className="h-[26px] w-[26px] rounded-[9px] bg-avatar" />
            <View className="h-[12px] w-[84px] rounded-[4px] bg-raised" />
            <View className="h-[22px] w-[70px] flex-row items-center gap-[6px] rounded-[7px] bg-raised ps-[9px]">
              <View className={`h-[7px] w-[7px] rounded-[3px] ${dot}`} />
            </View>
          </View>
          <View className="h-[14px] w-full rounded-[4px] bg-raised" />
          <View className="h-[14px] w-[82%] rounded-[4px] bg-raised" />
          <View className="flex-row gap-[6px]">
            <View className="h-[30px] w-[58px] rounded-[9px] border border-line" />
            <View className="h-[30px] w-[74px] rounded-[9px] border border-line" />
          </View>
        </View>
      ))}
    </View>
  );
}
