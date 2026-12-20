import type { DebateDetail, Side } from '@consensus/shared';
import { useState } from 'react';
import { View } from 'react-native';
import { useCastVote } from '../../hooks/useCastVote';
import { HoldTile } from '../../ui/HoldTile';
import { toast } from '../../ui/Toast';
import { Txt } from '../../ui/Txt';
import { tileStateFor } from '../../ui/tileState';
import { ResultBlock } from './ResultBlock';
import { VoteConfirm } from './VoteConfirm';

/**
 * The two answers, large, to hold. Once the reader has a side this is the
 * result instead: the same numbers everyone else sees.
 */
export function VoteBlock({ debate }: { debate: DebateDetail }) {
  const { cast, optimistic } = useCastVote(debate.id);
  const [confirming, setConfirming] = useState<Side | null>(null);
  const my = debate.myStance ?? optimistic;
  const labelOf = (side: Side) => (side === 'A' ? debate.sideALabel : debate.sideBLabel);

  const held = (side: Side) => {
    if (cast(side)) toast(`You are on ${labelOf(side)}. Your arguments are open.`, side === 'A' ? 'sideA' : 'sideB');
  };

  if (my) return <ResultBlock debate={debate} myStance={my} />;

  return (
    <View className="mt-[22px]">
      <View className="flex-row gap-3">
        {(['A', 'B'] as const).map((side) => (
          <HoldTile
            key={side}
            side={side}
            label={labelOf(side)}
            pct={null}
            state={tileStateFor(side, null)}
            size="vote"
            className="flex-1"
            onCast={() => held(side)}
            onTooQuick={() => toast('Hold it down to vote.')}
            onConfirm={() => setConfirming(side)}
          />
        ))}
      </View>
      <Txt size={12} tone="ink3" auto className="mt-3 leading-[18px]">
        Hold a side for a moment to vote. Your first vote is permanent — after it, the only way to switch is an argument
        that changes your mind.
      </Txt>
      {confirming ? (
        <VoteConfirm
          label={labelOf(confirming)}
          onClose={() => setConfirming(null)}
          onConfirm={() => {
            const side = confirming;
            setConfirming(null);
            held(side);
          }}
        />
      ) : null}
    </View>
  );
}
