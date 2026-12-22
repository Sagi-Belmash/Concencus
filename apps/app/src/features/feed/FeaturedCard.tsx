import type { Argument, DebateSummary, Side } from '@consensus/shared';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import type { FeedConfirm } from './useFeedVote';
import { useCardLift } from './useCardLift';
import { useFeedVote } from './useFeedVote';
import { hashtag } from '../../lib/hashtag';
import { countLabel, percentA, timeLeft } from '../../lib/format';
import { shareLink } from '../../lib/share';
import { statusLabel } from '../../lib/status';
import { withVote } from '../../lib/withVote';
import { tagChips } from '../../components/TagChip';
import { AnimatedPressable } from '../../ui/animated';
import { Avatar } from '../../ui/Avatar';
import { IconButton } from '../../ui/IconButton';
import { MindsCount } from '../../ui/MindsCount';
import { SplitBar } from '../../ui/SplitBar';
import { Txt } from '../../ui/Txt';
import { HoldTile } from '../../ui/HoldTile';
import { Meta } from '../../ui/Meta';
import { cardGlowStyle } from '../../ui/webStyles';
import { tileStateFor } from '../../ui/tileState';
import { CommunityReplies } from './CommunityReplies';

type Props = {
  debate: DebateSummary;
  /** The viewer's side, null before they vote. */
  stance: Side | null;
  onOpen: () => void;
  /** Opening a hashtag on the card narrows the feed to it. */
  onTagPress?: (tag: string) => void;
  /** The card asks the screen's one confirm sheet instead of keeping its own. */
  askVote?: (confirm: FeedConfirm | null) => void;
};

/** "Featured today": the first debate of the feed, large enough to answer from. */
export function FeaturedCard({ debate, stance, onOpen, onTagPress, askVote }: Props) {
  const router = useRouter();
  const vote = useFeedVote(debate, askVote);
  const my = stance ?? vote.optimistic;
  const counts = stance === null && my !== null ? withVote(debate.counts, my) : debate.counts;
  const pctA = percentA(counts.votesA, counts.votesB);
  const closed = debate.status !== 'open';
  const lift = useCardLift();

  // The share button says it did for a moment after the link is copied.
  const [shared, setShared] = useState(false);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (settle.current) clearTimeout(settle.current);
  }, []);
  const share = () => {
    void shareLink(`/d/${debate.id}`, debate.title).then((ok) => {
      if (!ok) return;
      setShared(true);
      if (settle.current) clearTimeout(settle.current);
      settle.current = setTimeout(() => setShared(false), 1200);
    });
  };

  const openThread = (post: Argument) => router.push(`/d/${debate.id}/t/${post.id}`);
  // "3 days left": the long form the rail uses, not "Ends in".
  const closes = timeLeft(debate.endsAt) ?? statusLabel(debate);

  return (
    <AnimatedPressable
      accessibilityRole="link"
      onPress={onOpen}
      className="min-w-0 flex-[999_1_520px] flex-col rounded-[14px] bg-card p-5"
      style={[my ? cardGlowStyle(my) : undefined, lift.style]}
      {...lift.props}
    >
      <View className="flex-row items-start gap-[14px]">
        <Avatar url={debate.author.avatarUrl} name={debate.author.displayName} size={44} />
        <View className="min-w-0 flex-1">
          <Txt size={24} weight="semibold" tone="ink" heading={3} className="leading-[30px] tracking-[-0.015em]" auto>
            {debate.title}
          </Txt>
        </View>
        <IconButton icon="share" label="Share debate" size={32} look="ghost" did={shared} onPress={share} />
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
              closes,
            ]}
          />
        </View>

        <View className="min-w-0 flex-[1_1_330px] flex-col">
          <CommunityReplies
            debateId={debate.id}
            argumentCount={counts.argumentCount}
            open={my !== null}
            sideALabel={debate.sideALabel}
            sideBLabel={debate.sideBLabel}
            onOpen={openThread}
          />
        </View>
      </View>
    </AnimatedPressable>
  );
}
