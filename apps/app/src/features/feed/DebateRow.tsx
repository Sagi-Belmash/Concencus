import type { DebateSummary, Side } from '@consensus/shared';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { VoteConfirm } from '../debate/VoteConfirm';
import { hashtag } from '../../lib/hashtag';
import { countLabel, percentA, timeAgo } from '../../lib/format';
import { statusLabel } from '../../lib/status';
import { withVote } from '../../lib/withVote';
import { tagChips } from '../../components/TagChip';
import { Avatar } from '../../ui/Avatar';
import { HoldTile } from '../../ui/HoldTile';
import { Meta } from '../../ui/Meta';
import { Txt } from '../../ui/Txt';
import { cardGlowStyle } from '../../ui/webStyles';
import { useBreakpoints } from '../../ui/useBreakpoints';
import { tileStateFor } from '../../ui/tileState';
import { useFeedVote } from './useFeedVote';

type Props = {
  debate: DebateSummary;
  /** The viewer's side, null before they vote. */
  stance: Side | null;
  /** Opening a hashtag on the row narrows the feed to it. */
  onTagPress?: (tag: string) => void;
};

/** One debate in "All debates": the question on the left, its two answers to hold on the right. */
export function DebateRow({ debate, stance, onTagPress }: Props) {
  const router = useRouter();
  const { compact } = useBreakpoints();
  const vote = useFeedVote(debate);
  const [floor, setFloor] = useState(0);
  const my = stance ?? vote.optimistic;
  const counts = stance === null && my !== null ? withVote(debate.counts, my) : debate.counts;
  const pctA = percentA(counts.votesA, counts.votesB);
  const closed = debate.status !== 'open';
  const open = () => router.push(`/d/${debate.id}`);

  // The answers are kept near square, as a floor the text can push past but never shrink.
  const measure = (width: number) => setFloor(compact ? 0 : Math.round(width / 4));

  return (
    <View
      onLayout={(event) => measure(event.nativeEvent.layout.width)}
      className={
        compact
          ? 'flex-col gap-[14px] rounded-[16px] border border-line bg-card p-5'
          : 'flex-row items-stretch gap-[22px] rounded-[16px] border border-line bg-card px-6 py-5'
      }
      style={[floor ? { minHeight: Math.max(150, floor) } : null, my ? cardGlowStyle(my) : undefined]}
    >
      <Pressable accessibilityRole="link" onPress={open} className={compact ? 'shrink-0' : 'w-[43%] shrink-0'}>
        <View className={compact ? 'gap-2' : 'h-full flex-col justify-between gap-3 py-0.5'}>
          <View className="gap-[7px]">
            <Meta
              tone="ink3"
              items={[
                debate.category ? hashtag(debate.category.name) : null,
                ...tagChips(debate.tags, onTagPress),
                timeAgo(debate.createdAt),
                statusLabel(debate),
              ]}
            />
            <Txt size={19} weight="semibold" tone="ink" className="leading-[25px] tracking-[-0.018em]" auto>
              {debate.title}
            </Txt>
          </View>
          <View className="flex-row flex-wrap items-center gap-[7px]">
            <Avatar url={debate.author.avatarUrl} name={debate.author.displayName} size={22} />
            <Txt size={11} tone="ink2" numberOfLines={1} auto>
              {debate.author.displayName}
            </Txt>
            <Txt size={11} tone="ink3" numberOfLines={1}>
              · {countLabel(debate.mindsChanged, 'mind changed', 'minds changed')}
            </Txt>
          </View>
        </View>
      </Pressable>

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
              closed={closed}
              className="min-w-[62px]"
              style={my ? { flexGrow: share, flexBasis: 0 } : { flexGrow: 1, flexBasis: 0 }}
              {...vote.tile(side)}
            />
          );
        })}
      </View>

      {vote.confirm ? <VoteConfirm {...vote.confirm} /> : null}
    </View>
  );
}
