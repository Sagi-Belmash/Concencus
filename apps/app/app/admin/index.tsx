import { REPORT_STATUSES, type ReportStatus } from '@consensus/shared';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorText } from '../../src/api/errors';
import { AdminNav } from '../../src/features/admin/AdminNav';
import { ReportRow } from '../../src/features/admin/ReportRow';
import { useReportQueue } from '../../src/features/admin/useAdmin';
import { ScreenHeader } from '../../src/features/profile/ScreenHeader';
import { StateView } from '../../src/features/profile/StateView';

const STATUS_LABEL: Record<ReportStatus, string> = { open: 'Open', actioned: 'Actioned', dismissed: 'Dismissed' };

/** Report queue: one card per reported target, most reported first. */
export default function AdminQueueScreen() {
  const [status, setStatus] = useState<ReportStatus>('open');
  const q = useReportQueue(status);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  const header = (
    <View className="mx-auto w-full max-w-3xl gap-4 px-4 pb-4 pt-4">
      <AdminNav current="queue" />
      <View className="flex-row gap-2">
        {REPORT_STATUSES.map((s) => (
          <Pressable
            key={s}
            onPress={() => setStatus(s)}
            accessibilityRole="button"
            className={`rounded-full px-3 py-1 ${s === status ? 'bg-fg' : 'border border-border'}`}
          >
            <Text className={`text-sm ${s === status ? 'text-bg' : 'text-fg'}`}>{STATUS_LABEL[s]}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  const body = () => {
    if (q.isPending) return <StateView loading />;
    if (q.isError) return <StateView message={errorText(q.error)} onRetry={() => void q.refetch()} />;
    return (
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => <ReportRow report={item} />}
        ListEmptyComponent={<Text className="text-muted">Nothing here. Nice.</Text>}
        ItemSeparatorComponent={() => <View className="h-3" />}
        onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && void q.fetchNextPage()}
        className="flex-1"
        contentContainerClassName="mx-auto w-full max-w-3xl px-4 pb-4"
      />
    );
  };

  // Header sits outside the list so tabs + nav stay visible while loading or on error.
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <ScreenHeader title="Moderation" />
      {header}
      {body()}
    </SafeAreaView>
  );
}
