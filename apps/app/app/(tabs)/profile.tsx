import { Link } from 'expo-router';
import Head from 'expo-router/head';
import { useState } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { errorText } from '../../src/api/errors';
import { RequireAuth } from '../../src/auth';
import { BadgeChips } from '../../src/features/profile/BadgeChips';
import { EditProfileForm } from '../../src/features/profile/EditProfileForm';
import { ProfileHeader } from '../../src/features/profile/ProfileHeader';
import { Section } from '../../src/features/profile/Section';
import { StateView } from '../../src/features/profile/StateView';
import { StatsRow } from '../../src/features/profile/StatsRow';
import { VotesList } from '../../src/features/profile/VotesList';
import { useMe } from '../../src/hooks/useMe';

export default function ProfileScreen() {
  return (
    <>
      <Head>
        <title>My profile · Consensus</title>
      </Head>
      <RequireAuth>
        <MyProfile />
      </RequireAuth>
    </>
  );
}

function MyProfile() {
  const me = useMe();
  const [editing, setEditing] = useState(false);

  if (me.isPending) return <StateView loading />;
  if (me.isError) return <StateView message={errorText(me.error)} onRetry={() => void me.refetch()} />;
  const u = me.data;

  const actions = (
    <Link href="/settings" asChild>
      <Pressable accessibilityRole="button" accessibilityLabel="Settings" className="rounded-full p-2 active:bg-surface">
        <Text className="text-xl text-fg">⚙</Text>
      </Pressable>
    </Link>
  );

  return (
    <ScrollView className="flex-1 bg-bg" contentContainerClassName="mx-auto w-full max-w-2xl gap-6 p-4">
      <ProfileHeader
        displayName={u.displayName}
        username={u.username}
        avatarUrl={u.avatarUrl}
        bio={u.bio}
        actions={actions}
      />
      {editing ? (
        <EditProfileForm me={u} onDone={() => setEditing(false)} />
      ) : (
        <Pressable onPress={() => setEditing(true)} className="self-start rounded-full border border-border px-4 py-1.5">
          <Text className="text-sm font-semibold text-fg">Edit profile</Text>
        </Pressable>
      )}
      <StatsRow stats={u.stats} />
      <Section title="Badges">
        <BadgeChips badges={u.badges} />
      </Section>
      <Section title="My votes">
        <Text className="text-sm text-muted">
          {u.showVotes ? 'Visible on your public profile.' : 'Only you can see these.'}
        </Text>
        <VotesList votes={u.votes} />
      </Section>
    </ScrollView>
  );
}
