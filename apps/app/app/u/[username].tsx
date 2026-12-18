import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text } from 'react-native';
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
import { useBlock } from '../../src/hooks/useBlock';
import { useMe } from '../../src/hooks/useMe';
import { useProfile } from '../../src/hooks/useProfile';

export default function PublicProfileScreen() {
  const { username = '' } = useLocalSearchParams<{ username: string }>();
  const profile = useProfile(username);
  const me = useMe();
  const block = useBlock();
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
    const toggleBlock = () =>
      block.mutate({
        user: { id: p.id, username: p.username, displayName: p.displayName, avatarUrl: p.avatarUrl },
        blocked: !p.blockedByMe,
      });
    const blockButton = isMe ? null : (
      <Pressable
        onPress={toggleBlock}
        disabled={block.isPending}
        className={`rounded-full px-3 py-1.5 ${p.blockedByMe ? 'border border-border' : 'bg-danger'}`}
      >
        <Text className={`text-sm font-semibold ${p.blockedByMe ? 'text-fg' : 'text-onPrimary'}`}>
          {p.blockedByMe ? 'Unblock' : 'Block'}
        </Text>
      </Pressable>
    );
    return (
      <ScrollView className="flex-1 bg-bg" contentContainerClassName="mx-auto w-full max-w-2xl gap-6 p-4">
        <ProfileHeader
          displayName={p.displayName}
          username={p.username}
          avatarUrl={p.avatarUrl}
          bio={p.blockedByMe ? null : p.bio}
          actions={blockButton}
        />
        {block.isError ? <Text className="text-sm text-danger">{errorText(block.error)}</Text> : null}
        {p.blockedByMe ? (
          <Text className="rounded-xl bg-surface p-3 text-muted">
            You blocked @{p.username}. You won&apos;t see their arguments or replies.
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
            <Text className="text-sm text-muted">@{p.username} keeps their votes private.</Text>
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
      <ScreenHeader title={p ? p.displayName : `@${username}`} right={menu} />
      {body()}
    </SafeAreaView>
  );
}
