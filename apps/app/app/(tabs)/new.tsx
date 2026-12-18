import Head from 'expo-router/head';
import { useRef, type ComponentRef } from 'react';
import { ScrollView } from 'react-native';
import { RequireAuth } from '../../src/auth';
import { CreateDebateForm } from '../../src/features/create/CreateDebateForm';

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
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  return (
    <ScrollView
      ref={scroll}
      className="flex-1 bg-surface"
      contentContainerClassName="w-full max-w-3xl self-center p-4 pb-16"
      keyboardShouldPersistTaps="handled"
    >
      <CreateDebateForm onInvalid={() => scroll.current?.scrollTo({ y: 0, animated: true })} />
    </ScrollView>
  );
}
