import { router } from 'expo-router';
import Head from 'expo-router/head';
import { View } from 'react-native';
import { Button } from '../../src/ui/Button';
import { Icon } from '../../src/ui/Icon';
import { Page } from '../../src/ui/Page';
import { Txt } from '../../src/ui/Txt';

/** A dead link: what might have happened to it, and the two ways out of here. */
export default function NotFoundScreen() {
  return (
    <Page>
      <Head>
        <title>Page not found · Consensus</title>
      </Head>
      {/* The page's own air above the block, on top of the scroll area's padding. */}
      <View className="mx-auto mt-[34px] w-full max-w-[520px] items-center">
        <Icon name="info" size={44} className="text-ink3" />
        <Txt size={24} weight="semibold" tone="ink" heading={1} className="mt-[18px] tracking-[-0.02em]">
          This page is not here
        </Txt>
        <Txt size={14} tone="ink2" className="mt-2.5 text-center leading-[24px]">
          It may have been removed by its author, hidden by a moderator, or it may never have existed. If you followed a
          link from somewhere, the link is wrong.
        </Txt>
        <View className="mt-[22px] flex-row flex-wrap justify-center gap-2.5">
          <Button label="Back to the feed" variant="solid" size="xl" onPress={() => router.replace('/')} />
          <Button label="Search instead" variant="outline" size="xl" onPress={() => router.push('/search')} />
        </View>
      </View>
    </Page>
  );
}
