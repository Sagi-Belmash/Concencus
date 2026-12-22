import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, type GestureResponderEvent } from 'react-native';
import { motion } from '@consensus/ui';

/** How long a fired tile keeps its fill when no answer comes back, before giving up. */
const CAST_GRACE_MS = 1200;
/** The fill's curve over the hold: quick off the mark, then steady, so the tile answers the finger at once. */
export const HOLD = Easing.bezier(0.3, 0.58, 0.45, 1);

/**
 * What the press on the tile is doing. The web ends every press with a click,
 * and Enter sends its click on the way down, so the click on its own cannot
 * say whether the press it belongs to was already answered.
 */
type Press = 'idle' | 'holding' | 'tooQuick' | 'cast' | 'blocked' | 'key';
/** The click that ends a press comes straight after the press is let go. One that comes this much later belongs to no press. */
const CLICK_FOLLOWS_MS = 400;

export interface HoldPressOptions {
  disabled: boolean;
  /** The tile's box, read at each press. */
  box: { w: number; h: number };
  /** Held for the whole duration: the vote is cast. */
  onCast?: () => void;
  /** Chosen with no press behind it that could be held, as a key or a screen reader's activate action sends: ask first instead. */
  onConfirm?: () => void;
}

/**
 * The press on an answer tile. A vote is permanent, so it asks for a press you
 * have to mean: the fill grows from where the tile was pressed to its far
 * corner, and only when it gets there is the vote cast. A tap casts nothing. A
 * key cannot be held the way a finger can, and the browser answers a key on
 * its own when it is let go, so a key asks first. So does a press with no
 * pointer behind it, which is what a screen reader sends.
 *
 * The tile draws the fill: `origin` says where it starts and how far it must
 * reach, `progress` how far it has got.
 */
export function useHoldPress({ disabled, box, onCast, onConfirm }: HoldPressOptions) {
  /** How far the fill has got, 0 to 1. */
  const progress = useRef(new Animated.Value(0)).current;
  /** Where the press was made, in the tile, and the radius that reaches its far corner. */
  const origin = useRef({ x: 0, y: 0, r: 1 });
  const [holding, setHolding] = useState(false);
  /** The vote is on its way: the fill stays until it lands. */
  const [firing, setFiring] = useState(false);
  const press = useRef<Press>('idle');
  /** When the press was last answered. */
  const answeredAt = useRef(0);
  const answer = (state: Press) => {
    press.current = state;
    answeredAt.current = Date.now();
  };
  const grace = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      // Leaving the screen in the middle of a hold ends the hold: nothing is cast from a tile that is gone.
      press.current = 'idle';
      progress.stopAnimation();
      if (grace.current) clearTimeout(grace.current);
    },
    [progress],
  );

  // The tile has its answer, from this hold or from another way in: the fill has nothing left to
  // wait for. It goes at once, as it does in the design, and what is underneath — the side taken,
  // with its share — shows from that moment. Only a vote that never lands is left to the timer.
  useEffect(
    () => {
      if (!disabled) return;
      press.current = 'idle';
      progress.stopAnimation();
      progress.setValue(0);
      if (grace.current) clearTimeout(grace.current);
      setFiring(false);
      setHolding(false);
    },
    [disabled, progress],
  );

  const begin = (event: GestureResponderEvent) => {
    // One hold at a time: a second finger neither restarts nor joins it.
    if (press.current === 'holding') return;
    // A key is answered here, once. The click the web sends after it then finds nothing left to do.
    if ((event.nativeEvent as { key?: string }).key !== undefined) {
      answer('key');
      if (!disabled) onConfirm?.();
      return;
    }
    answer(disabled ? 'blocked' : 'holding');
    if (disabled) return;
    const { w, h } = box;
    const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);
    const x = clamp(event.nativeEvent.locationX ?? w / 2, w);
    const y = clamp(event.nativeEvent.locationY ?? h / 2, h);
    // Sized so that reaching the furthest corner of the tile is exactly the end of the hold.
    origin.current = { x, y, r: Math.max(1, Math.hypot(Math.max(x, w - x), Math.max(y, h - y))) };
    if (grace.current) clearTimeout(grace.current);
    setFiring(false);
    progress.setValue(0);
    setHolding(true);
    Animated.timing(progress, { toValue: 1, duration: motion.holdMs, easing: HOLD, useNativeDriver: false }).start(
      ({ finished }) => {
        // Let go, or answered another way, before the circle was full.
        if (!finished || press.current !== 'holding') return;
        answer('cast');
        setFiring(true);
        onCast?.();
        // The vote is on its way. Should nothing come back, let the fill go; an answer ends it sooner (above).
        grace.current = setTimeout(() => {
          setFiring(false);
          setHolding(false);
        }, CAST_GRACE_MS);
      },
    );
  };

  // Let go too soon. Nothing is cast, and the click that ends the press is no choice.
  const end = () => {
    if (press.current !== 'holding') return;
    answer('tooQuick');
    progress.stopAnimation();
    setHolding(false);
  };

  /** The click the web sends after a press, or on its own for a screen reader. */
  const click = () => {
    const state = press.current;
    // The pointer is still down: the hold goes on, and nothing else happens.
    if (state === 'holding') return;
    // A press answered more than a moment ago has no click of its own left to come, so a click now belongs to no press.
    const stale = state !== 'idle' && Date.now() - answeredAt.current > CLICK_FOLLOWS_MS;
    // An answered press keeps its answer until it expires: a key is followed by more than one click.
    if (state !== 'idle' && !stale) return;
    press.current = 'idle';
    // Nothing was held: a screen reader's choice. Ask first. A tile that takes no votes stays quiet.
    if (!disabled) onConfirm?.();
  };

  return { progress, origin, holding, firing, begin, end, click };
}
