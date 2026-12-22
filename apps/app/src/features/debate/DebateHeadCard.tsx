import type { DebateDetail } from '@consensus/shared';
import type { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { LinkifiedText } from '../../components/LinkifiedText';
import { countLabel, timeAgoLong } from '../../lib/format';
import { hashtag } from '../../lib/hashtag';
import { ranForLabel, statusLabel } from '../../lib/status';
import { shareLink } from '../../lib/share';
import { Avatar } from '../../ui/Avatar';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { Meta } from '../../ui/Meta';
import { Tag } from '../../ui/Tags';
import { Txt } from '../../ui/Txt';
import { cardGlowStyle, webStyle } from '../../ui/webStyles';
import { PostMenu } from '../moderation/PostMenu';

/** The top of the debate page: the question, what it means, who asked, and what can be done with it. */
export function DebateHeadCard({ debate, children }: { debate: DebateDetail; children?: ReactNode }) {
  const router = useRouter();
  const closed = debate.status === 'closed';
  const canEdit = debate.isMine && Date.now() < new Date(debate.editableUntil).getTime();
  // The card lights up in your side's colour only while the debate can still be answered.
  const my = debate.status === 'open' ? debate.myStance : null;
  const openAuthor = () => {
    if (debate.author.username) router.push(`/u/${debate.author.username}`);
  };

  return (
    <View
      className={`rounded-[16px] border border-line bg-card ${closed ? 'p-5' : 'p-[22px]'}`}
      style={[my ? cardGlowStyle(my) : null, webStyle({ transition: 'background 420ms ease' })]}
    >
      <View className="flex-row items-start gap-4">
        <View className="min-w-0 flex-1">
          {closed ? (
            <View className="mb-[10px] flex-row flex-wrap items-center gap-[10px]">
              <Tag icon={<Icon name="lock" size={13} className="text-ink2" />}>Closed</Tag>
              <Meta
                className="min-w-0 flex-1"
                items={[debate.category && hashtag(debate.category.name), debate.result && `ended ${timeAgoLong(debate.result.closedAt)}`]}
              />
            </View>
          ) : debate.category ? (
            <View className="mb-2">
              <Meta size={11} tone="ink3" items={[hashtag(debate.category.name)]} />
            </View>
          ) : null}
          <Txt size={30} weight="semibold" tone="ink" heading={1} auto className="leading-9 tracking-[-0.02em]">
            {debate.title}
          </Txt>
          {debate.description ? (
            <LinkifiedText className="mt-3 max-w-[680px] text-14 leading-[22px] text-ink2">{debate.description}</LinkifiedText>
          ) : null}
          <View className="mt-4 flex-row flex-wrap items-center gap-2">
            {/* 24px drawn; a pixel of padding each way gives it the 26px target the design gives its byline links. */}
            <Pressable
              onPress={openAuthor}
              disabled={!debate.author.username}
              accessibilityRole="link"
              accessibilityLabel={debate.author.displayName}
              className="m-[1px] p-[1px]"
            >
              <Avatar url={debate.author.avatarUrl} name={debate.author.displayName} size={24} />
            </Pressable>
            <Meta
              size={12}
              tone="ink3"
              // Takes the rest of the row beside the picture and wraps inside it, instead of dropping below it on a narrow screen.
              className="min-w-0 flex-1 tabular-nums"
              items={[
                <Pressable
                  key="author"
                  onPress={openAuthor}
                  disabled={!debate.author.username}
                  accessibilityRole="link"
                  // Only 16px tall; block padding lifts it to 26 and the matching negative margin keeps the line where it was.
                  className="-my-[5px] py-[5px]"
                >
                  <Txt size={12} tone="ink2" auto>
                    {debate.author.displayName}
                  </Txt>
                </Pressable>,
                closed ? ranForLabel(debate) : `opened ${timeAgoLong(debate.createdAt)}`,
                countLabel(debate.counts.argumentCount, 'argument', 'arguments'),
                closed ? null : statusLabel(debate),
                debate.editedAt ? 'edited' : null,
              ]}
            />
          </View>
        </View>
        <View className="flex-row gap-2">
          <IconButton icon="share" label="Share" onPress={() => void shareLink(`/d/${debate.id}`, debate.title)} />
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
