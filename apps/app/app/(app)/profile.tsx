import { useRouter } from 'expo-router';
import Head from 'expo-router/head';
import { useState } from 'react';
import { View } from 'react-native';
import { errorText } from '../../src/api/errors';
import { RequireAuth } from '../../src/auth';
import { BadgeChips } from '../../src/features/profile/BadgeChips';
import { EditProfileForm } from '../../src/features/profile/EditProfileForm';
import { ProfileHeader } from '../../src/features/profile/ProfileHeader';
import { StatsRow } from '../../src/features/profile/StatsRow';
import { VotesList } from '../../src/features/profile/VotesList';
import { useMe } from '../../src/hooks/useMe';
import { monthYear } from '../../src/lib/format';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { Loading } from '../../src/ui/Feedback';
import { Page } from '../../src/ui/Page';
import { Sheet } from '../../src/ui/Sheet';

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
  const router = useRouter();
  const me = useMe();
  const [editing, setEditing] = useState(false);

  if (me.isPending) return <Loading />;
  if (me.isError) {
    return (
      <Page>
        <EmptyState title="Couldn't load your profile" body={errorText(me.error)} actionLabel="Try again" onAction={() => void me.refetch()} />
      </Page>
    );
  }
  const u = me.data;

  return (
    <Page>
      <View className="rounded-[16px] border border-line bg-card p-5">
        <ProfileHeader
          displayName={u.displayName}
          username={u.username}
          avatarUrl={u.avatarUrl}
          bio={u.bio}
          joined={monthYear(u.createdAt)}
          actions={
            <>
              <Button label="Edit profile" variant="outline" icon="edit" onPress={() => setEditing(true)} />
              <Button label="Settings" variant="outline" icon="settings" onPress={() => router.push('/settings')} />
            </>
          }
        />
        <StatsRow stats={u.stats} />
        <BadgeChips badges={u.badges} />
      </View>
      <VotesList
        votes={u.votes}
        name={u.displayName}
        note={u.showVotes ? 'Anyone can see these while the setting is on.' : 'Only you can see these. Turn them on in Settings to show them on your profile.'}
      />
      <Sheet open={editing} onClose={() => setEditing(false)} title="Edit profile">
        <EditProfileForm me={u} onDone={() => setEditing(false)} />
      </Sheet>
    </Page>
  );
}
