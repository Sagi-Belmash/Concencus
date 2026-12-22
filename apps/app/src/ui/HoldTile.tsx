import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import type { Side } from '@consensus/shared';
import { motion } from '@consensus/ui';
import { pointerStyle, tileGlassStyle } from './webStyles';
import { Txt, type Tone, type TxtSize, type Weight } from './Txt';
import { FitLabel } from './FitLabel';
import { AnimatedView, AnimatedPressable } from './animated';
import { useHoldPress } from './useHoldPress';

export type TileSize = 'row' | 'hero' | 'vote';
/** `open` takes a vote; `mine` is the side you took; `other` is the one you did not. */
export type TileState = 'open' | 'mine' | 'other';

const SETTLE_BACK_MS = 240;
/** The design's smooth curve: it settles without a wobble. */
const SMOOTH = Easing.bezier(0.22, 0.9, 0.3, 1);
/** The design's bouncy curve: it goes past where it is going, and turns back. */
const BOUNCY = Easing.bezier(0.34, 1.56, 0.64, 1);
/** The legs of a landing tile's swell, as parts of `motion.bouncyMs`: out to full, back under, to rest. */
const SWELL = [0.34, 0.28, 0.38];

interface Look {
  label: TxtSize;
  pct: TxtSize;
  weight: Weight;
  /** The number sits tighter the bigger it is. */
  track: string;
  box: string;
  /** The narrowest a tile gets, so a short answer never collapses beside a long one. */
  minW: string;
  minH: string;
  layout: 'column' | 'row' | 'column-wide';
  lift: number;
  /** Degrees a side tips once the tile is answered, each side away from the other. Zero: it stays square. */
  lean: number;
  /** The number's size at each size its label takes, in a look where the label steps down. */
  pctSteps?: Partial<Record<TxtSize, TxtSize>>;
}

// Spelled out: Tailwind only builds the class names it can see in the source.
const LOOK: Record<TileSize, Look> = {
  // A feed row: two answers side by side inside the card, splaying apart once answered.
  row: {
    label: 26, pct: 32, weight: 'semibold', track: 'tracking-[-0.02em]', box: 'rounded-[16px] p-[10px]', minW: 'min-w-[62px]', minH: '',
    layout: 'column', lift: -7, lean: 1.6,
    pctSteps: { 26: 32, 21: 24, 17: 19, 13: 15, 11: 13 },
  },
  // The featured card: one answer a row, the label on its own.
  hero: { label: 25, pct: 27, weight: 'bold', track: 'tracking-[-0.02em]', box: 'rounded-[12px] px-4', minW: '', minH: 'min-h-[86px]', layout: 'row', lift: -3, lean: 0 },
  // The debate page: the two answers are the page.
  vote: { label: 26, pct: 38, weight: 'bold', track: 'tracking-[-0.025em]', box: 'rounded-[16px] p-4', minW: '', minH: 'min-h-[190px]', layout: 'column-wide', lift: -6, lean: 0 },
};
const WASH: Record<Side, string> = { A: 'bg-washA', B: 'bg-washB' };
const FULL: Record<Side, string> = { A: 'bg-sideA', B: 'bg-sideB' };
const ON: Record<Side, Tone> = { A: 'onA', B: 'onB' };

export interface HoldTileProps {
  side: Side;
  label: string;
  /** That side's share of the votes, 0–100. Only shown once the reader has answered. */
  pct: number | null;
  state: TileState;
  size: TileSize;
  /** A closed debate keeps its answers on show but takes no more votes. */
  closed?: boolean;
  /** Once answered, the tile takes its share of the row (`pct`) rather than half of it, and glides there. */
  byShare?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
  /** Held for the whole duration: the vote is cast. */
  onCast?: () => void;
  /** Chosen with no press behind it that could be held: ask first instead. */
  onConfirm?: () => void;
}

/**
 * An answer you hold to take (see `useHoldPress`): the side's colour fills
 * the tile as a circle growing from the finger, and reaches the far corner at
 * exactly the end of the hold. Until then it sits square. Once taken, the tile
 * is solid and raised, the other greyed, and the two lean apart where the look
 * has a lean. The change from one state to the other glides: size, lean and
 * lift all travel on the same curve.
 */
export function HoldTile({
  side,
  label,
  pct,
  state,
  size,
  closed = false,
  byShare = false,
  className = '',
  style,
  onCast,
  onConfirm,
}: HoldTileProps) {
  const look = LOOK[size];
  const settled = state !== 'open';
  const disabled = settled || closed;
  const mine = state === 'mine';

  // Kept in state: while the tile glides to its share of the row, its label re-reads the room at every step.
  const [box, setBox] = useState({ w: 0, h: 0 });
  const { progress, origin, holding, firing, begin, end, click } = useHoldPress({ disabled, box, onCast, onConfirm });
  // The size the label settled on: the number under it steps down with it.
  const [labelSize, setLabelSize] = useState<TxtSize>(look.label);
  const pctSize = look.pctSteps?.[labelSize] ?? look.pct;

  const wasMine = useRef(mine);
  const lift = useRef(new Animated.Value(mine ? look.lift : 0)).current;
  // How far this side leans once answered, in degrees. A and B lean opposite ways.
  const leanTo = side === 'A' ? -look.lean : look.lean;
  const lean = useRef(new Animated.Value(settled ? leanTo : 0)).current;
  // Degrees in, degrees out: this only adds the unit, which an Animated.Value cannot carry.
  const rotate = lean.interpolate({ inputRange: [-1, 1], outputRange: ['-1deg', '1deg'] });
  // The swell of a tile landing on your side: none at 0, done at 1.
  const swell = useRef(new Animated.Value(mine ? 1 : 0)).current;
  const scale = swell.interpolate({
    inputRange: [0, SWELL[0], SWELL[0] + SWELL[1], 1],
    outputRange: [1, 1.1, 0.985, 1],
  });
  // Its part of the row: half until answered, then its share of the vote.
  const shareTo = settled && pct !== null ? pct / 100 : 0.5;
  const share = useRef(new Animated.Value(shareTo)).current;

  // Everything that changes when a tile is answered glides there on one curve,
  // so its size and its lean travel together. A tile that was already settled
  // simply sits that way.
  useEffect(() => {
    // Flex is layout, and layout cannot ride the native driver. Transforms can.
    const glide = (value: Animated.Value, to: number, inLayout: boolean) =>
      Animated.timing(value, { toValue: to, duration: motion.smoothMs, easing: SMOOTH, useNativeDriver: !inLayout }).start();
    glide(lean, settled ? leanTo : 0, false);
    glide(lift, mine ? look.lift : 0, false);
    if (byShare) glide(share, shareTo, true);
  }, [mine, settled, look.lift, leanTo, byShare, shareTo, lean, lift, share]);

  // Landing on your side, a tile swells and comes back to size. It sets out
  // from rest, so there is no jump in it; the turn is the curve's own.
  useEffect(() => {
    const landed = mine && !wasMine.current;
    wasMine.current = mine;
    if (!landed) {
      swell.stopAnimation();
      swell.setValue(mine ? 1 : 0);
      return;
    }
    const leg = (to: number, part: number) =>
      Animated.timing(swell, { toValue: to, duration: motion.bouncyMs * part, easing: BOUNCY, useNativeDriver: true });
    swell.setValue(0);
    const [out, back] = SWELL;
    Animated.sequence([leg(out, out), leg(out + back, back), leg(1, SWELL[2])]).start();
  }, [mine, swell]);

  // A hold that did not end in a vote shrinks away again.
  useEffect(() => {
    if (holding || firing) return;
    Animated.timing(progress, { toValue: 0, duration: SETTLE_BACK_MS, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
  }, [holding, firing, state, progress]);

  const { x, y, r } = origin.current;
  const { w } = box;
  const all = { inputRange: [0, 1], extrapolate: 'clamp' as const };
  const diameter = progress.interpolate({ ...all, outputRange: [0, 2 * r] });
  const corner = progress.interpolate({ ...all, outputRange: [0, r] });
  const discLeft = progress.interpolate({ ...all, outputRange: [x, x - r] });
  const discTop = progress.interpolate({ ...all, outputRange: [y, y - r] });
  // The copy of the label inside the circle, pinned to the tile's own position.
  const copyLeft = progress.interpolate({ ...all, outputRange: [-x, -(x - r)] });
  const copyTop = progress.interpolate({ ...all, outputRange: [-y, -(y - r)] });

  const bg = mine ? FULL[side] : settled ? 'bg-greyed' : WASH[side];
  const tone: Tone = mine ? ON[side] : settled ? 'onGreyed' : 'onWash';
  const gap = look.layout === 'row' ? 'flex-row gap-[14px]' : look.layout === 'column-wide' ? 'flex-col gap-[6px]' : 'flex-col gap-1';

  const content = (insideCircle: boolean) => (
    <View className={`items-center justify-center ${gap}`}>
      <FitLabel text={label} base={look.label} weight={look.weight} tone={insideCircle ? ON[side] : tone} room={w - 32} onSize={setLabelSize} />
      {!insideCircle && settled && pct !== null ? (
        <Txt size={pctSize} weight="bold" tone={tone} className={look.track} style={{ fontVariant: ['tabular-nums'] }}>
          {pct}%
        </Txt>
      ) : null}
    </View>
  );

  return (
    <AnimatedPressable
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${label}${settled && pct !== null ? `, ${pct}%` : ''}`}
      accessibilityHint={disabled ? undefined : 'Hold to vote. Your first vote is permanent.'}
      accessibilityState={{ disabled, selected: mine }}
      accessibilityActions={disabled ? undefined : [{ name: 'activate', label: `Vote for ${label}` }]}
      onAccessibilityAction={() => onConfirm?.()}
      onPressIn={begin}
      onPressOut={end}
      onPress={click}
      onLayout={(event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setBox((last) => (last.w === width && last.h === height ? last : { w: width, h: height }));
      }}
      className={`relative items-center justify-center overflow-hidden ${look.box} ${look.minH} ${look.minW} ${bg} ${
        mine ? (size === 'vote' ? 'shadow-vote' : 'shadow-pop') : ''
      } ${className}`}
      style={[
        pointerStyle(!disabled),
        settled ? undefined : tileGlassStyle(side),
        byShare ? { flexGrow: share, flexBasis: 0 } : null,
        style,
        { transform: [{ translateY: lift }, { scale }, { rotate }] },
      ]}
    >
      {content(false)}
      {/* The fill goes in the same moment the answer shows beneath it, not a frame later. */}
      {holding && !settled ? (
        <AnimatedView
          pointerEvents="none"
          className={`absolute items-center justify-center overflow-hidden ${FULL[side]}`}
          style={{ width: diameter, height: diameter, left: discLeft, top: discTop, borderRadius: corner }}
        >
          <AnimatedView className="absolute items-center justify-center" style={{ width: w, height: box.h, left: copyLeft, top: copyTop }}>
            {content(true)}
          </AnimatedView>
        </AnimatedView>
      ) : null}
    </AnimatedPressable>
  );
}
