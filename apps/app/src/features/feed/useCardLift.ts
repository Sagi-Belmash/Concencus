import { useRef, useState } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';
import { webStyle } from '../../ui/webStyles';

/**
 * A feed card answers the pointer: it rises three pixels and throws a soft
 * shadow while hovered, and sinks back a little under a press. The inline
 * transform takes the page's own press scale out of play, so the pressed move
 * is drawn here, on every platform. The card must be an AnimatedPressable:
 * a plain one does not read the animated values this returns.
 */
export function useCardLift() {
  const [hovered, setHovered] = useState(false);
  const lift = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.timing(lift, { toValue: v, duration: 160, useNativeDriver: true }).start();

  return {
    props: {
      onHoverIn: () => {
        setHovered(true);
        to(-3);
      },
      onHoverOut: () => {
        setHovered(false);
        to(0);
      },
      onPressIn: () => {
        to(-1);
        Animated.timing(scale, { toValue: 0.996, duration: 100, useNativeDriver: true }).start();
      },
      onPressOut: () => {
        to(hovered ? -3 : 0);
        Animated.spring(scale, { toValue: 1, friction: 6, tension: 180, useNativeDriver: true }).start();
      },
    },
    style: [
      webStyle({
        boxShadow: hovered ? '0 16px 34px -18px var(--shadow)' : undefined,
        transition: 'box-shadow 160ms ease',
      }),
      { transform: [{ translateY: lift }, { scale }] },
    ] as StyleProp<ViewStyle>,
  };
}
