import type { DebateDetail } from '@consensus/shared';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { LinkifiedText } from '../../components/LinkifiedText';
import { PostMenu } from '../moderation/PostMenu';
import { timeAgo } from '../../lib/format';
import { hashtag } from '../../lib/hashtag';

type Props = { debate: DebateDetail };

function statusText(d: DebateDetail): string | null {
  if (d.status === 'closed') return 'Ended';
  if (d.status === 'locked') return 'Locked';
  if (!d.endsAt) return null;
  const ms = new Date(d.endsAt).getTime() - Date.now();
  if (ms <= 0) return 'Ended';
  const h = Math.ceil(ms / 3_600_000);
  return h < 48 ? `Ends in ${h}h` : `Ends in ${Math.ceil(h / 24)}d`;
}

export function DebateHeader({ debate }: Props) {
  const status = statusText(debate);
  const canEdit = debate.isMine && Date.now() < new Date(debate.editableUntil).getTime();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <Pressable onPress={goBack} accessibilityRole="button" className="py-1 pe-3">
          <Text className="font-semibold text-primary">← Back</Text>
        </Pressable>
        <View className="flex-row items-center gap-2">
          {canEdit && (
            <Pressable onPress={() => router.push(`/d/${debate.id}/edit`)} accessibilityRole="button" className="py-1 ps-3">
              <Text className="font-semibold text-primary">Edit</Text>
            </Pressable>
          )}
          <PostMenu targetType="debate" targetId={debate.id} author={debate.author} />
        </View>
      </View>
      <View className="flex-row flex-wrap items-center gap-2">
        {debate.category && (
          <Text className="text-xs font-semibold text-primary">{hashtag(debate.category.name)}</Text>
        )}
        {status && <Text className="text-xs font-semibold text-danger">{status}</Text>}
      </View>
      <Text className="text-2xl font-bold text-fg" style={{ writingDirection: 'auto' }}>
        {debate.title}
      </Text>
      {debate.description ? <LinkifiedText className="text-base text-fg">{debate.description}</LinkifiedText> : null}
      <Text className="text-xs text-muted">
        by {debate.author.displayName} · {timeAgo(debate.createdAt)}
        {debate.editedAt ? ' · edited' : ''}
      </Text>
    </View>
  );
}
