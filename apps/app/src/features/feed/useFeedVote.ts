import type { Side } from '@consensus/shared';
import { useState } from 'react';
import { useCastVote } from '../../hooks/useCastVote';
import type { HoldTileProps } from '../../ui/HoldTile';
import { toast } from '../../ui/Toast';

type Labels = { id: string; sideALabel: string; sideBLabel: string };
export type TileHandlers = Pick<HoldTileProps, 'onCast' | 'onTooQuick' | 'onConfirm' | 'onBlocked'>;

/**
 * A vote cast from the feed. Hold a tile and the vote goes out; the app answers
 * each way it can go: cast, let go too soon, pressed after the fact.
 */
export function useFeedVote(debate: Labels) {
  const { cast, optimistic } = useCastVote(debate.id);
  const [confirming, setConfirming] = useState<Side | null>(null);
  const labelOf = (side: Side) => (side === 'A' ? debate.sideALabel : debate.sideBLabel);

  const held = (side: Side) => {
    if (cast(side)) toast(`You are on ${labelOf(side)}.`, side === 'A' ? 'sideA' : 'sideB');
  };

  const tile = (side: Side): TileHandlers => ({
    onCast: () => held(side),
    onTooQuick: () => toast('Hold it down to vote.'),
    onConfirm: () => setConfirming(side),
    onBlocked: () => toast('That is a vote. It does not come back.'),
  });

  const confirm = confirming
    ? {
        label: labelOf(confirming),
        onClose: () => setConfirming(null),
        onConfirm: () => {
          const side = confirming;
          setConfirming(null);
          held(side);
        },
      }
    : null;

  return { optimistic, tile, confirm };
}
