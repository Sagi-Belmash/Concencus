import Head from 'expo-router/head';
import { Pressable, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorText } from '../src/api/errors';
import { RequireAuth, useSignOut } from '../src/auth';
import { ScreenHeader } from '../src/features/profile/ScreenHeader';
import { Section } from '../src/features/profile/Section';
import { StateView } from '../src/features/profile/StateView';
import { BlockedUsersList } from '../src/features/settings/BlockedUsersList';
import { DeleteAccountSection } from '../src/features/settings/DeleteAccountSection';
import { ExportDataButton } from '../src/features/settings/ExportDataButton';
import { ShowVotesToggle } from '../src/features/settings/ShowVotesToggle';
import { useMe } from '../src/hooks/useMe';

export default function SettingsScreen() {
  return (
    <RequireAuth>
      <Settings />
    </RequireAuth>
  );
}

function Settings() {
  const me = useMe();
  const signOut = useSignOut();

  const body = () => {
    if (me.isPending) return <StateView loading />;
    if (me.isError) return <StateView message={errorText(me.error)} onRetry={() => void me.refetch()} />;
    return (
      <ScrollView className="flex-1 bg-bg" contentContainerClassName="mx-auto w-full max-w-2xl gap-8 p-4">
        <Section title="Privacy">
          <ShowVotesToggle value={me.data.showVotes} />
        </Section>
        <Section title="Blocked users">
          <BlockedUsersList users={me.data.blockedUsers} />
        </Section>
        <Section title="Account">
          <Pressable
            onPress={() => void signOut()}
            accessibilityRole="button"
            className="self-start rounded-full border border-border px-4 py-1.5"
          >
            <Text className="text-sm font-semibold text-fg">Sign out</Text>
          </Pressable>
        </Section>
        <Section title="Your data">
          <ExportDataButton />
        </Section>
        <Section title="Danger zone">
          <DeleteAccountSection />
        </Section>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <Head>
        <title>Settings · Consensus</title>
      </Head>
      <ScreenHeader title="Settings" />
      {body()}
    </SafeAreaView>
  );
}
