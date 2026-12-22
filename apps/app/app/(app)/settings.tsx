import { Redirect } from 'expo-router';
import Head from 'expo-router/head';
import { useState } from 'react';
import { View } from 'react-native';
import { errorText } from '../../src/api/errors';
import { queryClient } from '../../src/api/queryClient';
import { RequireAuth, useSignOut } from '../../src/auth';
import { BlockedUsersList } from '../../src/features/settings/BlockedUsersList';
import { DeleteAccountSection } from '../../src/features/settings/DeleteAccountSection';
import { ExportDataButton } from '../../src/features/settings/ExportDataButton';
import { SettingRow } from '../../src/features/settings/SettingRow';
import { SettingsCard } from '../../src/features/settings/SettingsCard';
import { ThemeSetting } from '../../src/features/settings/ThemeSetting';
import { useMe } from '../../src/hooks/useMe';
import { useUpdateMe } from '../../src/hooks/useUpdateMe';
import { BackLink } from '../../src/ui/BackLink';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { Loading } from '../../src/ui/Feedback';
import { Page } from '../../src/ui/Page';
import { Switch } from '../../src/ui/Switch';
import { Txt } from '../../src/ui/Txt';

export default function SettingsScreen() {
  const signOut = useSignOut();
  const [phase, setPhase] = useState<'idle' | 'signingOut' | 'done'>('idle');
  const [signOutError, setSignOutError] = useState<string | null>(null);
  // Signing out here must land on the feed, not trip RequireAuth's redirect to sign-in.
  if (phase === 'done') return <Redirect href="/" />;
  if (phase === 'signingOut') return <Loading />;
  const signOutToFeed = async () => {
    setSignOutError(null);
    setPhase('signingOut');
    try {
      await signOut();
      // The cache drops only once the session is truly gone; a failed sign-out must keep live data.
      queryClient.clear();
      setPhase('done');
    } catch {
      setSignOutError("Couldn't sign you out. Check your connection and try again.");
      setPhase('idle');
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
  const update = useUpdateMe();

  if (me.isPending) return <Loading />;
  if (me.isError) {
    return (
      <Page width="form">
        <EmptyState title="Couldn't load your settings" body={errorText(me.error)} actionLabel="Try again" onAction={() => void me.refetch()} />
      </Page>
    );
  }
  const u = me.data;

  return (
    <Page width="form">
      <Head>
        <title>Settings · Consensus</title>
      </Head>
      <BackLink label="Back to your profile" fallback="/profile" />
      <Txt size={24} weight="semibold" tone="ink" heading={1} auto className="mb-5 tracking-[-0.02em]">
        Settings
      </Txt>
      <View className="flex-col gap-4">
        <SettingsCard title="Appearance">
          <ThemeSetting />
        </SettingsCard>

        <SettingsCard title="Your account">
          <View className="border-b border-line">
            <Switch
              title="Show my votes on my profile"
              hint="Off by default. Totals on each debate are always public; which side you took is not."
              value={u.showVotes}
              onChange={(showVotes) => update.mutate({ showVotes })}
            />
          </View>
          {update.isError ? (
            <Txt size={12} tone="danger" auto className="mt-2">
              {errorText(update.error)}
            </Txt>
          ) : null}
          <SettingRow label="Email" value={u.email} />
          <SettingRow label="Username" value={u.username} />
        </SettingsCard>

        <SettingsCard title="Blocked people">
          <BlockedUsersList users={u.blockedUsers} />
        </SettingsCard>

        <SettingsCard title="Your data">
          <ExportDataButton />
        </SettingsCard>

        <SettingsCard title="Delete your account">
          <DeleteAccountSection onDeleted={onSignOut} />
        </SettingsCard>

        <View>
          <Button label="Sign out" variant="outline" onPress={() => void onSignOut()} />
          {signOutError ? (
            <Txt size={12} tone="danger" auto className="mt-2">
              {signOutError}
            </Txt>
          ) : null}
        </View>
      </View>
    </Page>
  );
}
