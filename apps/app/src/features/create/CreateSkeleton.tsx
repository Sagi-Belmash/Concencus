import { View } from 'react-native';
import { Card } from '../../ui/Card';
import { Skeleton } from '../../ui/Skeleton';

/** The form's room before the daily count arrives, so the limit gate is settled before any of it mounts. */
export function CreateSkeleton() {
  return (
    <Card radius={16} padding={20} className="flex-col gap-5">
      <Skeleton className="h-[40px] rounded-[10px]" />
      <Skeleton className="h-[96px] rounded-[10px]" />
      <View className="flex-row gap-[14px]">
        <Skeleton className="h-[40px] flex-1 rounded-[10px]" />
        <Skeleton className="h-[40px] flex-1 rounded-[10px]" />
      </View>
      <Skeleton className="h-[40px] rounded-[10px]" />
    </Card>
  );
}
