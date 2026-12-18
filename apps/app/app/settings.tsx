import { Redirect } from 'expo-router';
import Head from 'expo-router/head';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorText } from '../src/api/errors';
import { queryClient } from '../src/api/queryClient';
import { RequireAuth, useAuthState } from '../src/auth';
import { ScreenHeader } from '../src/features/profile/ScreenHeader';
import { Section } from '../src/features/profile/Section';
import { StateView } from '../src/features/profile/StateView';
import { BlockedUsersList } from '../src/features/settings/BlockedUsersList';
import { DeleteAccountSection } from '../src/features/settings/DeleteAccountSection';
import { ExportDataButton } from '../src/features/settings/ExportDataButton';
import { SignOutButton } from '../src/features/settings/SignOutButton';
import { ShowVotesToggle } from '../src/features/settings/ShowVotesToggle';
import { useMe } from '../src/hooks/useMe';

export default function SettingsScreen() {
  const { signOut } = useAuthState();
  const [phase, setPhase] = useState<'idle' | 'signingOut' | 'done'>('idle');
  const [signOutError, setSignOutError] = useState<string | null>(null);
  // Signing out here must land on the feed, not trip RequireAuth's redirect to sign-in.
  if (phase === 'done') return <Redirect href="/" />;
  if (phase === 'signingOut') return <StateView loading />;
  const signOutToFeed = async () => {
    setSignOutError(null);
    setPhase('signingOut');
    try {
      await signOut();
      setPhase('done');
    } catch {
      setSignOutError("Couldn't sign you out. Check your connection and try again.");
      setPhase('idle');
    } finally {
      queryClient.clear();
    }
  };
  return (
    <RequireAuth>
      <Settings onSignOut={signOutToFeed} signOutError={signOutError} />
    </RequireAuth>
  );
}

function Settings({ onSignOut, signOutError }: { onSignOut: () => Promise<void>; signOutError: string | null }) {
  const me = useMe();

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
        <Section title="Your data">
          <ExportDataButton />
        </Section>
        <Section title="Account">
          <SignOutButton onSignOut={() => void onSignOut()} />
          {signOutError ? <Text className="text-sm text-danger">{signOutError}</Text> : null}
        </Section>
        <Section title="Danger zone">
          <DeleteAccountSection onDeleted={onSignOut} />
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
