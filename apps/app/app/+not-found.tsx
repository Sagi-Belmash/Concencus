import { router } from 'expo-router';
import Head from 'expo-router/head';
import { View } from 'react-native';
import { StateMessage } from '../src/features/feed/StateMessage';

export default function NotFoundScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-surface">
      <Head>
        <title>Page not found · Consensus</title>
      </Head>
      <StateMessage
        title="Page not found"
        body="This link doesn't lead anywhere. The debate may have been removed, or the address is wrong."
        actionLabel="Go to the feed"
        onAction={() => router.replace('/')}
      />
    </View>
  );
}
