import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View, type GestureResponderEvent, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import type { Side } from '@consensus/shared';
import { motion } from '@consensus/ui';
import { pointerStyle, tileGlassStyle } from './webStyles';
import { Txt, type Tone, type TxtSize, type Weight } from './Txt';
import { AnimatedView } from './animated';
import { AnimatedPressable } from './animated';


export type TileSize = 'row' | 'hero' | 'vote';
/** `open` takes a vote; `mine` is the side you took; `other` is the one you did not. */
export type TileState = 'open' | 'mine' | 'other';

const SETTLE_BACK_MS = 240;
/** How long a fired tile keeps its fill while the vote is on its way, before giving up. */
const CAST_GRACE_MS = 1200;

interface Look {
  label: TxtSize;
  pct: TxtSize;
  weight: Weight;
  box: string;
  minH: string;
  layout: 'column' | 'row' | 'column-wide';
  lift: number;
  lean: number;
}

// Spelled out: Tailwind only builds the class names it can see in the source.
const LOOK: Record<TileSize, Look> = {
  // A feed row: two answers side by side inside the card.
  row: { label: 26, pct: 32, weight: 'semibold', box: 'rounded-[16px] p-[10px]', minH: '', layout: 'column', lift: -7, lean: 1.6 },
  // The featured card: one answer a row, the label on its own.
  hero: { label: 25, pct: 27, weight: 'bold', box: 'rounded-[12px] px-4', minH: 'min-h-[86px]', layout: 'row', lift: -3, lean: 0 },
  // The debate page: the two answers are the page.
  vote: { label: 26, pct: 38, weight: 'bold', box: 'rounded-[16px] p-4', minH: 'min-h-[190px]', layout: 'column-wide', lift: -6, lean: 0 },
};
const WASH: Record<Side, string> = { A: 'bg-washA', B: 'bg-washB' };
const FULL: Record<Side, string> = { A: 'bg-sideA', B: 'bg-sideB' };
const ON: Record<Side, Tone> = { A: 'onA', B: 'onB' };
/** A side never loses its name: the label steps down through four sizes and then wraps. */
const STEPS: TxtSize[] = [21, 17, 13, 11];

/**
 * A label that steps down in size until it fits the tile it is in. The smaller
 * widths are estimated from the measured one, which is close enough to pick a step.
 */
function FitLabel({ text, base, weight, tone, room }: { text: string; base: TxtSize; weight: Weight; tone: Tone; room: number }) {
  const [measured, setMeasured] = useState<number | null>(null);
  let size: TxtSize = base;
  if (measured !== null && room > 0) {
    for (const step of STEPS) {
      if ((measured * step) / base <= room) break;
      size = step;
    }
  }
  const wraps = size === 11;
  return (
    <View onLayout={(event) => setMeasured(event.nativeEvent.layout.width)} className={wraps ? 'w-full items-center' : 'items-center'}>
      <Txt
        size={size}
        weight={weight}
        tone={tone}
        numberOfLines={wraps ? 2 : 1}
        className={wraps ? 'text-center leading-[14px]' : 'tracking-[-0.015em]'}
        auto
      >
        {text}
      </Txt>
    </View>
  );
}

export interface HoldTileProps {
  side: Side;
  label: string;
  /** That side's share of the votes, 0–100. Only shown once the reader has answered. */
  pct: number | null;
  state: TileState;
  size: TileSize;
  /** A closed debate keeps its answers on show but takes no more votes. */
  closed?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
  /** Held for the whole duration: the vote is cast. */
  onCast?: () => void;
  /** Let go too soon. Nothing was cast. */
  onTooQuick?: () => void;
  /** Chosen by keyboard or screen reader, which cannot hold: ask first instead. */
  onConfirm?: () => void;
  /** Pressed after the question is already answered. */
  onBlocked?: () => void;
}

/**
 * An answer you hold to take. A vote is permanent, so it asks for a press you
 * have to mean: the side's colour fills the tile as a circle growing from the
 * finger, and reaches the far corner at exactly the end of the hold. A tap
 * casts nothing. Once taken, the tile is solid and raised; the other is greyed.
 */
export function HoldTile({
  side,
  label,
  pct,
  state,
  size,
  closed = false,
  className = '',
  style,
  onCast,
  onTooQuick,
  onConfirm,
  onBlocked,
}: HoldTileProps) {
  const look = LOOK[size];
  const settled = state !== 'open';
  const disabled = settled || closed;
  const mine = state === 'mine';

  const progress = useRef(new Animated.Value(0)).current;
  const [holding, setHolding] = useState(false);
  const box = useRef({ w: 0, h: 0 });
  const origin = useRef({ x: 0, y: 0, r: 1 });
  const pointer = useRef(false);
  const fired = useRef(false);
  const grace = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasOpen = useRef(state === 'open');
  const lift = useRef(new Animated.Value(mine ? look.lift : 0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  // Raised once it is yours. A tile that has just been taken pops as it lands;
  // one that was already settled simply sits raised.
  useEffect(() => {
    if (mine && wasOpen.current) {
      Animated.spring(lift, { toValue: look.lift, speed: 16, bounciness: 12, useNativeDriver: true }).start();
      scale.setValue(1.1);
      Animated.spring(scale, { toValue: 1, speed: 16, bounciness: 8, useNativeDriver: true }).start();
    }
    wasOpen.current = state === 'open';
    if (!mine) {
      lift.setValue(0);
      scale.setValue(1);
    }
  }, [mine, state, look.lift, lift, scale]);

  // A hold that did not end in a vote shrinks away again.
  useEffect(() => {
    if (holding || fired.current) return;
    Animated.timing(progress, { toValue: 0, duration: SETTLE_BACK_MS, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
  }, [holding, state, progress]);

  useEffect(
    () => () => {
      if (grace.current) clearTimeout(grace.current);
    },
    [],
  );

  const begin = (event: GestureResponderEvent) => {
    pointer.current = true;
    if (disabled) return;
    const { w, h } = box.current;
    const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);
    const x = clamp(event.nativeEvent.locationX ?? w / 2, w);
    const y = clamp(event.nativeEvent.locationY ?? h / 2, h);
    // Sized so that reaching the furthest corner of the tile is exactly the end of the hold.
    origin.current = { x, y, r: Math.max(1, Math.hypot(Math.max(x, w - x), Math.max(y, h - y))) };
    fired.current = false;
    if (grace.current) clearTimeout(grace.current);
    progress.setValue(0);
    setHolding(true);
    Animated.timing(progress, { toValue: 1, duration: motion.holdMs, easing: Easing.linear, useNativeDriver: false }).start(
      ({ finished }) => {
        if (!finished || !pointer.current) return;
        pointer.current = false;
        fired.current = true;
        onCast?.();
        // The vote is on its way. Keep the fill; if nothing comes back, let it go.
        grace.current = setTimeout(() => {
          fired.current = false;
          setHolding(false);
        }, CAST_GRACE_MS);
      },
    );
  };

  const end = () => {
    const wasPressing = pointer.current;
    pointer.current = false;
    if (fired.current || !wasPressing) return;
    progress.stopAnimation();
    setHolding(false);
    onTooQuick?.();
  };

  const { x, y, r } = origin.current;
  const { w, h } = box.current;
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
      <FitLabel text={label} base={look.label} weight={look.weight} tone={insideCircle ? ON[side] : tone} room={w - 32} />
      {!insideCircle && settled && pct !== null ? (
        <Txt
          size={look.pct}
          weight="bold"
          tone={tone}
          className={look.layout === 'row' ? 'tracking-[-0.02em]' : 'tracking-[-0.025em]'}
          style={{ fontVariant: ['tabular-nums'] }}
        >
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
      onPress={() => {
        // A finger was already answered by the hold, whether or not it was long enough.
        if (pointer.current) {
          pointer.current = false;
          return;
        }
        if (disabled) onBlocked?.();
        else onConfirm?.();
      }}
      onLayout={(event: LayoutChangeEvent) => {
        box.current = { w: event.nativeEvent.layout.width, h: event.nativeEvent.layout.height };
      }}
      className={`relative items-center justify-center overflow-hidden ${look.box} ${look.minH} ${bg} ${
        mine ? (size === 'vote' ? 'shadow-vote' : 'shadow-pop') : ''
      } ${className}`}
      style={[
        pointerStyle(!disabled),
        settled ? undefined : tileGlassStyle(side),
        style,
        { transform: [{ translateY: lift }, { scale }, { rotate: `${side === 'A' ? -look.lean : look.lean}deg` }] },
      ]}
    >
      {content(false)}
      {holding ? (
        <AnimatedView
          pointerEvents="none"
          className={`absolute items-center justify-center overflow-hidden ${FULL[side]}`}
          style={{ width: diameter, height: diameter, left: discLeft, top: discTop, borderRadius: corner }}
        >
          <AnimatedView className="absolute items-center justify-center" style={{ width: w, height: h, left: copyLeft, top: copyTop }}>
            {content(true)}
          </AnimatedView>
        </AnimatedView>
      ) : null}
    </AnimatedPressable>
  );
}
