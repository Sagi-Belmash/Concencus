import { router } from 'expo-router';
import Head from 'expo-router/head';
import { EmptyState } from '../src/ui/EmptyState';
import { Page } from '../src/ui/Page';

export default function NotFoundScreen() {
  return (
    <Page>
      <Head>
        <title>Page not found · Consensus</title>
      </Head>
      <EmptyState
        title="Page not found"
        body="This link doesn't lead anywhere. The debate may have been removed, or the address is wrong."
        actionLabel="Go to the feed"
        onAction={() => router.replace('/')}
      />
    </Page>
  );
}
