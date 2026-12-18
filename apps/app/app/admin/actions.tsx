import { FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorText } from '../../src/api/errors';
import { ActionRow } from '../../src/features/admin/ActionRow';
import { AdminNav } from '../../src/features/admin/AdminNav';
import { useAdminActions } from '../../src/features/admin/useAdmin';
import { ScreenHeader } from '../../src/features/profile/ScreenHeader';
import { StateView } from '../../src/features/profile/StateView';

/** Audit log: every moderator action, newest first. */
export default function AdminActionsScreen() {
  const q = useAdminActions();
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  const body = () => {
    if (q.isPending) return <StateView loading />;
    if (q.isError) return <StateView message={errorText(q.error)} onRetry={() => void q.refetch()} />;
    return (
      <FlatList
        data={items}
        keyExtractor={(a) => a.id}
        renderItem={({ item }) => <ActionRow action={item} />}
        ListHeaderComponent={
          <View className="pb-2">
            <AdminNav current="log" />
          </View>
        }
        ListEmptyComponent={<Text className="text-muted">No actions yet.</Text>}
        onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && void q.fetchNextPage()}
        contentContainerClassName="mx-auto w-full max-w-3xl p-4"
      />
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <ScreenHeader title="Audit log" />
      {body()}
    </SafeAreaView>
  );
}
