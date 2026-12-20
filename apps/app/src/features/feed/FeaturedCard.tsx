import type { Argument, DebateSummary, Side } from '@consensus/shared';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { VoteConfirm } from '../debate/VoteConfirm';
import { useFeedVote } from './useFeedVote';
import { hashtag } from '../../lib/hashtag';
import { countLabel, percentA } from '../../lib/format';
import { shareLink } from '../../lib/share';
import { statusLabel } from '../../lib/status';
import { withVote } from '../../lib/withVote';
import { tagChips } from '../../components/TagChip';
import { Avatar } from '../../ui/Avatar';
import { IconButton } from '../../ui/IconButton';
import { MindsCount, SplitBar } from '../../ui/SplitBar';
import { Txt } from '../../ui/Txt';
import { HoldTile } from '../../ui/HoldTile';
import { Meta } from '../../ui/Meta';
import { toast } from '../../ui/Toast';
import { tileStateFor } from '../../ui/tileState';
import { CommunityReplies } from './CommunityReplies';

type Props = {
  debate: DebateSummary;
  /** The viewer's side, null before they vote. */
  stance: Side | null;
  onOpen: () => void;
  /** Opening a hashtag on the card narrows the feed to it. */
  onTagPress?: (tag: string) => void;
};

/** "Featured today": the first debate of the feed, large enough to answer from. */
export function FeaturedCard({ debate, stance, onOpen, onTagPress }: Props) {
  const router = useRouter();
  const vote = useFeedVote(debate);
  const my = stance ?? vote.optimistic;
  const counts = stance === null && my !== null ? withVote(debate.counts, my) : debate.counts;
  const pctA = percentA(counts.votesA, counts.votesB);
  const closed = debate.status !== 'open';

  const share = async () => {
    const copied = await shareLink(`/d/${debate.id}`, debate.title);
    toast(copied ? 'Link copied.' : 'Could not copy the link.');
  };
  const openThread = (post: Argument) => router.push(`/d/${debate.id}/t/${post.id}`);

  return (
    <View className="min-w-0 flex-[999_1_520px] flex-col rounded-[14px] bg-card p-5">
      <View className="flex-row items-start gap-[14px]">
        <Avatar url={debate.author.avatarUrl} name={debate.author.displayName} size={44} />
        <Pressable accessibilityRole="link" onPress={onOpen} className="min-w-0 flex-1">
          <Txt size={24} weight="semibold" tone="ink" className="leading-[30px] tracking-[-0.015em]" auto>
            {debate.title}
          </Txt>
        </Pressable>
        <IconButton icon="share" label="Share debate" size={32} look="ghost" onPress={() => void share()} />
      </View>

      <View className="mt-5 flex-row flex-wrap items-stretch gap-7">
        <View className="min-w-0 flex-[1_1_300px] flex-col">
          <View className="min-h-[150px] flex-col gap-3">
            {(['A', 'B'] as const).map((side) => (
              <HoldTile
                key={side}
                side={side}
                label={side === 'A' ? debate.sideALabel : debate.sideBLabel}
                pct={my ? (side === 'A' ? pctA : 100 - pctA) : null}
                state={tileStateFor(side, my)}
                size="hero"
                closed={closed}
                className="flex-1"
                {...vote.tile(side)}
              />
            ))}
          </View>
          <View className="mt-4">
            {my ? (
              <SplitBar votesA={counts.votesA} votesB={counts.votesB} labels={[debate.sideALabel, debate.sideBLabel]} />
            ) : (
              <Txt size={12} tone="ink2">
                Hold a side to see where everyone stands
              </Txt>
            )}
          </View>
          <View className="h-[22px]" />
          <MindsCount value={debate.mindsChanged} size={28} />
          <Meta
            className="mt-[14px] border-t border-line pt-[14px]"
            items={[
              debate.category && hashtag(debate.category.name),
              ...tagChips(debate.tags, onTagPress),
              debate.author.displayName,
              countLabel(counts.argumentCount, 'argument', 'arguments'),
              statusLabel(debate),
            ]}
          />
        </View>

        <View className="min-w-0 flex-[1_1_330px] flex-col">
          <CommunityReplies
            debateId={debate.id}
            argumentCount={counts.argumentCount}
            open={my !== null}
            onOpen={openThread}
          />
        </View>
      </View>

      {vote.confirm ? <VoteConfirm {...vote.confirm} /> : null}
    </View>
  );
}
