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
        ListEmptyComponent={<Text className="text-muted">No actions yet.</Text>}
        onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && void q.fetchNextPage()}
        className="flex-1"
        contentContainerClassName="mx-auto w-full max-w-3xl px-4 pb-4"
      />
    );
  };

  // Nav sits outside the list so it stays visible while loading or on error.
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <ScreenHeader title="Audit log" />
      <View className="mx-auto w-full max-w-3xl px-4 pb-2 pt-4">
        <AdminNav current="log" />
      </View>
      {body()}
    </SafeAreaView>
  );
}
