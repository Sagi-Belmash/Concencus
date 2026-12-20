import Head from 'expo-router/head';
import { View } from 'react-native';
import { errorText } from '../../../src/api/errors';
import { ActionRow } from '../../../src/features/admin/ActionRow';
import { AdminNav } from '../../../src/features/admin/AdminNav';
import { useAdminActions } from '../../../src/features/admin/useAdmin';
import { Button } from '../../../src/ui/Button';
import { Card } from '../../../src/ui/Card';
import { EmptyState } from '../../../src/ui/EmptyState';
import { Loading } from '../../../src/ui/Feedback';
import { Page } from '../../../src/ui/Page';
import { Txt } from '../../../src/ui/Txt';

/** Audit log: every moderator action, newest first. */
export default function AdminActionsScreen() {
  const q = useAdminActions();
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <Page>
      <Head>
        <title>Audit log · Consensus</title>
      </Head>
      <Txt size={24} weight="semibold" tone="ink" auto className="tracking-[-0.02em]">
        Moderation
      </Txt>
      <AdminNav current="log" />
      <View className="mt-4">
        {q.isPending ? (
          <Loading />
        ) : q.isError ? (
          <EmptyState title="Couldn't load the audit log" body={errorText(q.error)} actionLabel="Try again" onAction={() => void q.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState title="No actions yet" />
        ) : (
          <Card radius={16} padding={20}>
            {items.map((action) => (
              <ActionRow key={action.id} action={action} />
            ))}
            {q.hasNextPage ? (
              <Button label="Load more" variant="ghost" size="sm" busy={q.isFetchingNextPage} onPress={() => void q.fetchNextPage()} />
            ) : null}
          </Card>
        )}
      </View>
    </Page>
  );
}
