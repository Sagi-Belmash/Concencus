import { useLocalSearchParams, useRouter } from 'expo-router';
import Head from 'expo-router/head';
import { View } from 'react-native';
import { isApiError } from '../../../src/api/client';
import { errorText } from '../../../src/api/errors';
import { useBlock } from '../../../src/hooks/useBlock';
import { useMe } from '../../../src/hooks/useMe';
import { useProfile } from '../../../src/hooks/useProfile';
import { monthYear } from '../../../src/lib/format';
import { NoticeBar } from '../../../src/features/debate/NoticeBar';
import { PostMenu } from '../../../src/features/moderation/PostMenu';
import { BadgeChips } from '../../../src/features/profile/BadgeChips';
import { ProfileHeader } from '../../../src/features/profile/ProfileHeader';
import { StatsRow } from '../../../src/features/profile/StatsRow';
import { VotesList } from '../../../src/features/profile/VotesList';
import { BackLink } from '../../../src/ui/BackLink';
import { Button } from '../../../src/ui/Button';
import { EmptyState } from '../../../src/ui/EmptyState';
import { Loading } from '../../../src/ui/Feedback';
import { Page } from '../../../src/ui/Page';

/** Someone's public profile: who they are, how they have done, and their votes if they show them. */
export default function PublicProfileScreen() {
  const router = useRouter();
  const { username = '' } = useLocalSearchParams<{ username: string }>();
  const profile = useProfile(username);
  const me = useMe();
  const block = useBlock();
  const p = profile.data;
  const isMe = !!p && p.id === me.data?.id;

  if (profile.isPending) return <Loading />;
  if (profile.isError) {
    const missing = isApiError(profile.error) && profile.error.code === 'NOT_FOUND';
    return (
      <Page>
        <BackLink />
        <EmptyState
          title={missing ? "This user doesn't exist" : "Couldn't load this profile"}
          body={missing ? 'They may have deleted their account.' : errorText(profile.error)}
          actionLabel={missing ? 'Go to the feed' : 'Try again'}
          onAction={() => (missing ? router.replace('/') : void profile.refetch())}
        />
      </Page>
    );
  }

  if (!p) return null;
  const blocked = p.blockedByMe;
  const toggleBlock = () =>
    block.mutate({ user: { id: p.id, username: p.username, displayName: p.displayName, avatarUrl: p.avatarUrl }, blocked: !blocked });

  return (
    <Page>
      <Head>
        <title>{`${p.displayName} · Consensus`}</title>
      </Head>
      <BackLink />
      <View className="rounded-[16px] border border-line bg-card p-5">
        <ProfileHeader
          displayName={p.displayName}
          username={p.username}
          avatarUrl={p.avatarUrl}
          bio={blocked ? null : p.bio}
          joined={monthYear(p.createdAt)}
          actions={
            isMe ? (
              <Button label="Settings" variant="outline" icon="settings" onPress={() => router.push('/settings')} />
            ) : (
              <>
                <Button
                  label={blocked ? `Unblock ${p.displayName}` : 'Block'}
                  variant={blocked ? 'outline' : 'danger'}
                  busy={block.isPending}
                  onPress={toggleBlock}
                />
                <PostMenu
                  targetType="user"
                  targetId={p.id}
                  author={{ id: p.id, username: p.username, displayName: p.displayName, avatarUrl: p.avatarUrl }}
                  trigger={(open) => <Button label="Report" variant="outline" icon="flag" onPress={open} />}
                />
              </>
            )
          }
        />
        <StatsRow stats={p.stats} />
        <BadgeChips badges={p.badges} />
      </View>
      {block.isError ? <NoticeBar icon="info">{errorText(block.error)}</NoticeBar> : null}
      {blocked ? (
        <NoticeBar icon="info">
          You blocked {p.displayName}. You won&apos;t see their arguments or replies.
        </NoticeBar>
      ) : null}
      <VotesList votes={blocked ? null : p.votes} name={p.displayName} note="Anyone can see these." />
    </Page>
  );
}
