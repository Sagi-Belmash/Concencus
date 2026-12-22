import type { Side } from '@consensus/shared';
import { useState } from 'react';
import { useCastVote } from '../../hooks/useCastVote';
import type { VoteDebate } from '../../lib/votes';
import type { HoldTileProps } from '../../ui/HoldTile';

export type TileHandlers = Pick<HoldTileProps, 'onCast' | 'onConfirm'>;

/** What the one confirm sheet on the page is asked with. */
export type FeedConfirm = { label: string; onClose: () => void; onConfirm: () => void };

/**
 * A vote cast from the feed. Hold a tile and the vote goes out; a tile chosen
 * with nothing behind the press asks first. The asking goes up to the screen,
 * which keeps one sheet for the whole page. The tile settling on its side is
 * the whole answer: nothing is said over it.
 */
export function useFeedVote(debate: VoteDebate, onAsk?: (confirm: FeedConfirm | null) => void) {
  const { cast, optimistic } = useCastVote(debate);
  // Without a sheet above, the asking stays here, as its own.
  const [confirming, setConfirming] = useState<Side | null>(null);
  const labelOf = (side: Side) => (side === 'A' ? debate.sideALabel : debate.sideBLabel);

  const ask = (side: Side) => {
    if (onAsk) {
      onAsk({
        label: labelOf(side),
        onClose: () => onAsk(null),
        onConfirm: () => {
          cast(side);
          onAsk(null);
        },
      });
    } else {
      setConfirming(side);
    }
  };

  const tile = (side: Side): TileHandlers => ({
    onCast: () => cast(side),
    onConfirm: () => ask(side),
  });

  const confirm = confirming
    ? {
        label: labelOf(confirming),
        onClose: () => setConfirming(null),
        onConfirm: () => {
          cast(confirming);
          setConfirming(null);
        },
      }
    : null;

  return { optimistic, tile, confirm };
}
