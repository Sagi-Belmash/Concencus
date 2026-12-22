import { View } from 'react-native';
import { Skeleton } from './Skeleton';

/** The room a feed row takes before it arrives, so nothing moves when it does. */
export function FeedSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <View className="gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className="min-h-[150px] flex-row items-stretch gap-[22px] rounded-[16px] border border-line bg-card px-6 py-5">
          <View className="flex-[0_0_43%] flex-col justify-center gap-[11px]">
            <Skeleton className="h-[9px] w-[32%] rounded-[6px]" />
            <Skeleton className="h-[18px] w-[88%] rounded-[6px]" />
            <Skeleton className="h-[12px] w-[66%] rounded-[6px]" />
          </View>
          <View className="flex-1 flex-row gap-[10px] py-5">
            <Skeleton className="flex-1 rounded-[16px]" />
            <Skeleton className="flex-1 rounded-[16px]" />
          </View>
        </View>
      ))}
    </View>
  );
}
