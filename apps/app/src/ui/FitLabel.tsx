import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Txt, type Tone, type TxtSize, type Weight } from './Txt';
import { fitSize, WRAP_SIZE } from './fitSize';

/** Wide enough that no side label wraps inside it. It is only there to be measured. */
const MEASURE_WIDTH = 2000;

/**
 * A label that steps down in size until it fits the tile it is in, and wraps,
 * on as many lines as it takes, only at the smallest.
 *
 * Its width is read from a hidden copy set at the base size, never from the
 * label on show: a label measured at the size it had just been given can
 * swing back to a larger one and then down again, for as long as it is on
 * screen. A side never loses its name, and it settles on one size.
 */
export function FitLabel({
  text,
  base,
  weight,
  tone,
  room,
  onSize,
}: {
  text: string;
  base: TxtSize;
  weight: Weight;
  tone: Tone;
  room: number;
  /** Told the size settled on, so a number under the label can step down with it. */
  onSize?: (size: TxtSize) => void;
}) {
  const [atBase, setAtBase] = useState<number | null>(null);
  // Nothing is known about the width until both the label and the tile have been laid out.
  const size = atBase === null || room <= 0 ? base : fitSize(atBase, base, room);
  const wraps = size === WRAP_SIZE;

  useEffect(() => onSize?.(size), [size, onSize]);

  return (
    <>
      <View className={wraps ? 'w-full items-center' : 'items-center'}>
        <Txt size={size} weight={weight} tone={tone} numberOfLines={wraps ? undefined : 1} className={wraps ? 'text-center leading-[13px]' : 'tracking-[-0.015em]'} auto>
          {text}
        </Txt>
      </View>
      <View
        pointerEvents="none"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="absolute start-0 top-0 flex-row opacity-0"
        style={{ width: MEASURE_WIDTH }}
      >
        <View onLayout={(event) => setAtBase(event.nativeEvent.layout.width)}>
          <Txt size={base} weight={weight} tone={tone} numberOfLines={1} selectable={false} auto>
            {text}
          </Txt>
        </View>
      </View>
    </>
  );
}
