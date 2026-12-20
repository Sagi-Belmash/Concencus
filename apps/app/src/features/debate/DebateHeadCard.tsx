import type { DebateDetail } from '@consensus/shared';
import type { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { LinkifiedText } from '../../components/LinkifiedText';
import { tagChips } from '../../components/TagChip';
import { countLabel, timeAgoLong } from '../../lib/format';
import { hashtag } from '../../lib/hashtag';
import { statusLabel } from '../../lib/status';
import { shareLink } from '../../lib/share';
import { useFeedStore } from '../../stores/feedStore';
import { Avatar } from '../../ui/Avatar';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { Meta } from '../../ui/Meta';
import { Tag } from '../../ui/Tags';
import { toast } from '../../ui/Toast';
import { Txt } from '../../ui/Txt';
import { PostMenu } from '../moderation/PostMenu';

/** The top of the debate page: the question, what it means, who asked, and what can be done with it. */
export function DebateHeadCard({ debate, children }: { debate: DebateDetail; children?: ReactNode }) {
  const router = useRouter();
  const showTag = useFeedStore((state) => state.showTag);
  const closed = debate.status === 'closed';
  const canEdit = debate.isMine && Date.now() < new Date(debate.editableUntil).getTime();
  const share = async () => {
    const shared = await shareLink(`/d/${debate.id}`, debate.title);
    toast(shared ? 'Link copied.' : 'Could not copy the link.');
  };
  const openAuthor = () => {
    if (debate.author.username) router.push(`/u/${debate.author.username}`);
  };
  // A hashtag leads to the feed, filtered on it.
  const openTag = (tag: string) => {
    showTag(tag);
    router.navigate('/');
  };

  return (
    <View className="rounded-[16px] border border-line bg-card p-[22px]">
      <View className="flex-row items-start gap-4">
        <View className="min-w-0 flex-1">
          {closed ? (
            <View className="mb-[10px] flex-row flex-wrap items-center gap-[10px]">
              <Tag icon={<Icon name="lock" size={13} className="text-ink2" />}>Closed</Tag>
              <Meta
                className="min-w-0 flex-1"
                items={[debate.category && hashtag(debate.category.name), debate.result && `ended ${timeAgoLong(debate.result.closedAt)}`, ...tagChips(debate.tags, openTag)]}
              />
            </View>
          ) : debate.category || debate.tags.length > 0 ? (
            <View className="mb-2">
              <Meta size={11} tone="ink3" items={[debate.category ? hashtag(debate.category.name) : null, ...tagChips(debate.tags, openTag)]} />
            </View>
          ) : null}
          <Txt size={30} weight="semibold" tone="ink" auto className="leading-9 tracking-[-0.02em]">
            {debate.title}
          </Txt>
          {debate.description ? (
            <LinkifiedText className="mt-3 max-w-[680px] text-14 leading-[22px] text-ink2">{debate.description}</LinkifiedText>
          ) : null}
          <View className="mt-4 flex-row flex-wrap items-center gap-2">
            <Pressable onPress={openAuthor} disabled={!debate.author.username} accessibilityRole="link" accessibilityLabel={debate.author.displayName}>
              <Avatar url={debate.author.avatarUrl} name={debate.author.displayName} size={24} />
            </Pressable>
            <Meta
              // Takes the rest of the row beside the picture and wraps inside it, instead of dropping below it on a narrow screen.
              className="min-w-0 flex-1"
              items={[
                debate.author.displayName,
                `opened ${timeAgoLong(debate.createdAt)}`,
                countLabel(debate.counts.argumentCount, 'argument', 'arguments'),
                statusLabel(debate),
                debate.editedAt ? 'edited' : null,
              ]}
            />
          </View>
        </View>
        <View className="flex-row gap-2">
          <IconButton icon="share" label="Share" onPress={() => void share()} />
          <PostMenu
            targetType="debate"
            targetId={debate.id}
            author={debate.author}
            trigger={(open) => <IconButton icon="flag" label="Report" onPress={open} />}
          />
          {canEdit ? <IconButton icon="edit" label="Edit debate" onPress={() => router.push(`/d/${debate.id}/edit`)} /> : null}
        </View>
      </View>
      {children}
    </View>
  );
}
