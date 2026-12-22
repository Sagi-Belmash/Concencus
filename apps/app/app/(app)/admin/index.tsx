import { type ReportStatus } from '@consensus/shared';
import { useState } from 'react';
import { View } from 'react-native';
import Head from 'expo-router/head';
import { errorText } from '../../../src/api/errors';
import { AdminNav } from '../../../src/features/admin/AdminNav';
import { ReportRow } from '../../../src/features/admin/ReportRow';
import { useReportQueue } from '../../../src/features/admin/useAdmin';
import { Button } from '../../../src/ui/Button';
import { Card } from '../../../src/ui/Card';
import { EmptyState } from '../../../src/ui/EmptyState';
import { Loading } from '../../../src/ui/Feedback';
import { Page } from '../../../src/ui/Page';
import { Segmented, type TabItem } from '../../../src/ui/Tabs';
import { Txt } from '../../../src/ui/Txt';

const STATUSES: TabItem<ReportStatus>[] = [
  { key: 'open', label: 'Open' },
  { key: 'actioned', label: 'Actioned' },
  { key: 'dismissed', label: 'Dismissed' },
];

/** Report queue: one row per reported target, most reported first. */
export default function AdminQueueScreen() {
  const [status, setStatus] = useState<ReportStatus>('open');
  const q = useReportQueue(status);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <Page>
      <Head>
        <title>Moderation · Consensus</title>
      </Head>
      <Txt size={24} weight="semibold" tone="ink" auto className="tracking-[-0.02em]">
        Moderation
      </Txt>
      <AdminNav current="queue" />
      <View className="mt-4 flex-row flex-wrap items-center gap-3">
        <Segmented options={STATUSES} value={status} onChange={setStatus} label="Report status" size="md" />
        <View className="flex-1" />
        {q.isSuccess ? (
          <Txt size={12} tone="ink3" className="tabular-nums">
            {items.length}
            {q.hasNextPage ? '+' : ''} {status}
          </Txt>
        ) : null}
      </View>
      <View className="mt-4">
        {q.isPending ? (
          <Loading />
        ) : q.isError ? (
          <EmptyState title="Couldn't load reports" body={errorText(q.error)} actionLabel="Try again" onAction={() => void q.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState title="Nothing here" body={`No ${status} reports.`} />
        ) : (
          <Card radius={16} padding={20}>
            {items.map((report) => (
              <ReportRow key={report.id} report={report} />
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
