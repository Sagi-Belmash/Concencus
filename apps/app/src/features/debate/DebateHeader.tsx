import type { DebateDetail } from '@consensus/shared';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { BackButton } from '../../components/BackButton';
import { LinkifiedText } from '../../components/LinkifiedText';
import { TagChip } from '../../components/TagChip';
import { PostMenu } from '../moderation/PostMenu';
import { timeAgo } from '../../lib/format';
import { hashtag } from '../../lib/hashtag';
import { statusLabel } from '../../lib/status';
import { useFeedStore } from '../../stores/feedStore';

type Props = { debate: DebateDetail };

export function DebateHeader({ debate }: Props) {
  const status = statusLabel(debate);
  const canEdit = debate.isMine && Date.now() < new Date(debate.editableUntil).getTime();
  const showTag = useFeedStore((s) => s.showTag);
  const openTag = (tag: string) => {
    showTag(tag);
    router.navigate('/');
  };
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <BackButton />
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
        {debate.tags.map((t) => (
          <TagChip key={t} tag={t} onPress={() => openTag(t)} />
        ))}
        {status && (
          <Text className={`text-xs font-semibold ${status === 'Closed' ? 'text-danger' : 'text-muted'}`}>{status}</Text>
        )}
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
