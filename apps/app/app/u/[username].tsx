import { useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorText } from '../../src/api/errors';
import { isApiError } from '../../src/api/client';
import { PostMenu } from '../../src/features/moderation/PostMenu';
import { BadgeChips } from '../../src/features/profile/BadgeChips';
import { ProfileHeader } from '../../src/features/profile/ProfileHeader';
import { ScreenHeader } from '../../src/features/profile/ScreenHeader';
import { Section } from '../../src/features/profile/Section';
import { StateView } from '../../src/features/profile/StateView';
import { StatsRow } from '../../src/features/profile/StatsRow';
import { VotesList } from '../../src/features/profile/VotesList';
import { useMe } from '../../src/hooks/useMe';
import { useProfile } from '../../src/hooks/useProfile';

export default function PublicProfileScreen() {
  const { username = '' } = useLocalSearchParams<{ username: string }>();
  const profile = useProfile(username);
  const me = useMe();
  const p = profile.data;
  const isMe = !!p && p.id === me.data?.id;

  const body = () => {
    if (profile.isPending) return <StateView loading />;
    if (profile.isError) {
      return isApiError(profile.error) && profile.error.code === 'NOT_FOUND' ? (
        <StateView message="This user doesn't exist or deleted their account." />
      ) : (
        <StateView message={errorText(profile.error)} onRetry={() => void profile.refetch()} />
      );
    }
    if (!p) return null;
    return (
      <ScrollView className="flex-1 bg-bg" contentContainerClassName="mx-auto w-full max-w-2xl gap-6 p-4">
        <ProfileHeader
          displayName={p.displayName}
          username={p.username}
          avatarUrl={p.avatarUrl}
          bio={p.blockedByMe ? null : p.bio}
        />
        {p.blockedByMe ? (
          <Text className="rounded-xl bg-surface p-3 text-muted" style={{ writingDirection: 'auto' }}>
            You blocked {p.displayName}. You won&apos;t see their arguments or replies. Unblock from the ⋯ menu.
          </Text>
        ) : null}
        <StatsRow stats={p.stats} />
        <Section title="Badges">
          <BadgeChips badges={p.badges} />
        </Section>
        <Section title="Votes">
          {p.votes ? (
            <VotesList votes={p.votes} />
          ) : (
            <Text className="text-sm text-muted" style={{ writingDirection: 'auto' }}>
              {p.displayName} keeps their votes private.
            </Text>
          )}
        </Section>
      </ScrollView>
    );
  };

  const menu =
    p && !isMe ? (
      <PostMenu
        targetType="user"
        targetId={p.id}
        author={{ id: p.id, username: p.username, displayName: p.displayName, avatarUrl: p.avatarUrl }}
      />
    ) : null;

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <Head>
        <title>{`${p ? p.displayName : `@${username}`} · Consensus`}</title>
      </Head>
      <ScreenHeader title={p ? p.displayName : `@${username}`} right={menu} />
      {body()}
    </SafeAreaView>
  );
}
