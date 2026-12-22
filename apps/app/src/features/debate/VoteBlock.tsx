import type { DebateDetail, Side } from '@consensus/shared';
import { useState } from 'react';
import { View } from 'react-native';
import { useCastVote } from '../../hooks/useCastVote';
import { percentA } from '../../lib/format';
import { HoldTile } from '../../ui/HoldTile';
import { Txt } from '../../ui/Txt';
import { tileStateFor } from '../../ui/tileState';
import { ResultBlock } from './ResultBlock';
import { VoteConfirm } from './VoteConfirm';

/**
 * The two answers, large, to hold. They stay on screen once the reader has a
 * side — theirs solid and raised, the other greyed — over the result block.
 */
export function VoteBlock({ debate }: { debate: DebateDetail }) {
  const { cast, optimistic } = useCastVote(debate);
  const [confirming, setConfirming] = useState<Side | null>(null);
  const my = debate.myStance ?? optimistic;
  const labelOf = (side: Side) => (side === 'A' ? debate.sideALabel : debate.sideBLabel);
  // Counts already carry an optimistic vote (see useVote), so the tiles and the
  // result below it show the same split from the moment the hold lands.
  const pctA = percentA(debate.counts.votesA, debate.counts.votesB);
  const pctOf = (side: Side) => (side === 'A' ? pctA : 100 - pctA);

  return (
    <View className="mt-[22px]">
      <View className="flex-row gap-3">
        {(['A', 'B'] as const).map((side) => (
          <HoldTile
            key={side}
            side={side}
            label={labelOf(side)}
            pct={my ? pctOf(side) : null}
            state={tileStateFor(side, my)}
            size="vote"
            className="flex-1"
            onCast={() => cast(side)}
            onConfirm={() => setConfirming(side)}
          />
        ))}
      </View>
      {my ? (
        <ResultBlock debate={debate} myStance={my} />
      ) : (
        <Txt size={12} tone="ink3" auto className="mt-3 leading-[18px]">
          Hold a side for a moment to vote. Your first vote is permanent — after it, the only way to switch is an argument
          that changes your mind.
        </Txt>
      )}
      {confirming ? (
        <VoteConfirm
          label={labelOf(confirming)}
          onClose={() => setConfirming(null)}
          onConfirm={() => {
            cast(confirming);
            setConfirming(null);
          }}
        />
      ) : null}
    </View>
  );
}
