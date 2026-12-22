import type { DebateSummary, Side } from '@consensus/shared';
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import type { FeedConfirm } from './useFeedVote';
import { useCardLift } from './useCardLift';
import { useFeedVote } from './useFeedVote';
import { hashtag } from '../../lib/hashtag';
import { percentA, timeAgo } from '../../lib/format';
import { statusLabel } from '../../lib/status';
import { withVote } from '../../lib/withVote';
import { tagChips } from '../../components/TagChip';
import { AnimatedPressable } from '../../ui/animated';
import { Avatar } from '../../ui/Avatar';
import { HoldTile } from '../../ui/HoldTile';
import { Meta } from '../../ui/Meta';
import { Txt } from '../../ui/Txt';
import { cardGlowStyle } from '../../ui/webStyles';
import { useBreakpoints } from '../../ui/useBreakpoints';
import { tileStateFor } from '../../ui/tileState';

type Props = {
  debate: DebateSummary;
  /** The viewer's side, null before they vote. */
  stance: Side | null;
  /** Opening a hashtag on the row narrows the feed to it. */
  onTagPress?: (tag: string) => void;
  /** The row asks the screen's one confirm sheet instead of keeping its own. */
  askVote?: (confirm: FeedConfirm | null) => void;
};

/** One debate in "All debates": the question on the left, its two answers to hold on the right. */
export function DebateRow({ debate, stance, onTagPress, askVote }: Props) {
  const router = useRouter();
  const { compact } = useBreakpoints();
  const vote = useFeedVote(debate, askVote);
  const [floor, setFloor] = useState(0);
  const my = stance ?? vote.optimistic;
  const counts = stance === null && my !== null ? withVote(debate.counts, my) : debate.counts;
  const pctA = percentA(counts.votesA, counts.votesB);
  const closed = debate.status !== 'open';
  const open = () => router.push(`/d/${debate.id}`);
  const lift = useCardLift();

  // The answers are kept near square, as a floor the text can push past but never
  // shrink: a quarter of the row's inner width, less the gap the tiles already have.
  const measure = (width: number) => setFloor(compact ? 0 : Math.round((width - 48) / 4 - 28));

  return (
    <AnimatedPressable
      accessibilityRole="link"
      onPress={open}
      onLayout={(event) => measure(event.nativeEvent.layout.width)}
      className={
        compact
          ? 'flex-col gap-[14px] rounded-[16px] border border-line bg-card px-6 py-5'
          : 'flex-row items-stretch gap-[22px] rounded-[16px] border border-line bg-card px-6 py-5'
      }
      style={[floor ? { minHeight: Math.max(150, floor) } : null, my ? cardGlowStyle(my) : undefined, lift.style]}
      {...lift.props}
    >
      <View className={compact ? 'shrink-0' : closed ? 'w-[33%] shrink-0' : 'w-[43%] shrink-0'}>
        <View className={compact ? 'gap-2' : 'h-full flex-col justify-between gap-3 py-0.5'}>
          <View className="gap-[7px]">
            <Meta
              tone="ink3"
              items={[
                debate.category ? hashtag(debate.category.name) : null,
                ...(closed ? [] : tagChips(debate.tags, onTagPress)),
                timeAgo(debate.createdAt),
                closed ? null : statusLabel(debate),
              ]}
            />
            <Txt
              size={closed ? 23 : 19}
              weight="semibold"
              tone="ink"
              className={closed ? 'leading-[29px] tracking-[-0.018em]' : 'leading-[25px] tracking-[-0.018em]'}
              auto
            >
              {debate.title}
            </Txt>
          </View>
          <View className="flex-row flex-wrap items-center gap-[7px]">
            <Avatar url={debate.author.avatarUrl} name={debate.author.displayName} size={22} />
            <Txt size={11} tone="ink2" numberOfLines={1} auto>
              {debate.author.displayName}
            </Txt>
            <Txt size={11} tone="ink3">
              ·
            </Txt>
            <Txt size={11} tone="ink3" numberOfLines={1} className="tabular-nums">
              <Txt size={11} weight="semibold" tone="ink">
                {debate.mindsChanged.toLocaleString()}
              </Txt>
              {debate.mindsChanged === 1 ? ' mind changed' : ' minds changed'}
            </Txt>
            {closed ? <Txt size={11} tone="ink3">· {debate.status}</Txt> : null}
          </View>
        </View>
      </View>

      <View className={compact ? 'min-h-[128px] flex-row gap-[10px]' : 'min-w-0 flex-1 flex-row gap-[10px] py-5'}>
        {(['A', 'B'] as const).map((side) => {
          const share = side === 'A' ? pctA : 100 - pctA;
          return (
            <HoldTile
              key={side}
              side={side}
              label={side === 'A' ? debate.sideALabel : debate.sideBLabel}
              pct={my ? share : null}
              state={tileStateFor(side, my)}
              size="row"
              byShare
              closed={closed}
              className="min-w-[62px]"
              {...vote.tile(side)}
            />
          );
        })}
      </View>
    </AnimatedPressable>
  );
}
