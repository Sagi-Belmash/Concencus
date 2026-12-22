import { useRef } from 'react';
import type { ScrollViewInstance } from 'react-native';
import { View } from 'react-native';

import { RequireAuth } from '../../src/auth';
import { CreateDebateForm } from '../../src/features/create/CreateDebateForm';
import { BackLink } from '../../src/ui/BackLink';
import { Page } from '../../src/ui/Page';
import { Txt } from '../../src/ui/Txt';
import Head from 'expo-router/head';

export default function NewDebateScreen() {
  return (
    <RequireAuth>
      <Head>
        <title>New debate · Consensus</title>
      </Head>
      <NewDebate />
    </RequireAuth>
  );
}

function NewDebate() {
  const scroll = useRef<ScrollViewInstance>(null);
  return (
    <Page ref={scroll} width="page">
      <View className="mb-3">
        <BackLink label="Back to feed" />
      </View>
      <Txt size={24} weight="semibold" tone="ink" heading={1} auto className="mb-5 tracking-[-0.02em]">
        Start a debate
      </Txt>
      <CreateDebateForm onInvalid={() => scroll.current?.scrollTo({ y: 0, animated: true })} />
    </Page>
  );
}
