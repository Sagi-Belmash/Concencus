import { useEffect, useRef } from 'react';
import { Animated, Easing, I18nManager, View } from 'react-native';
import { AnimatedView } from '../ui/animated';

const BAR = 1.5;
const WIDTH = 18;
const GAP = 6.25;
/** Toward the far end of a bar, which depends on the reading side. */
const AHEAD = I18nManager.isRTL ? -1 : 1;
/** The end of a bar that sits nearest the edge of the screen. */
const NEAR_END = I18nManager.isRTL ? '100% 50%' : '0% 50%';

/**
 * Three bars while the menu is hidden. While it is showing, the outer two turn
 * about their near ends and cross, so the button reads as the way to close it.
 */
export function MenuIcon({ open }: { open: boolean }) {
  const turn = useRef(new Animated.Value(open ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(turn, { toValue: open ? 1 : 0, duration: 260, easing: Easing.bezier(0.3, 1.1, 0.5, 1), useNativeDriver: false }).start();
  }, [open, turn]);

  // A bar turns about its near end, then slides a little past it so the cross sits centred.
  const turnAbout = (direction: number) => ({
    transformOrigin: NEAR_END,
    transform: [
      { translateX: turn.interpolate({ inputRange: [0, 1], outputRange: [0, AHEAD * 2] }) },
      { rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${direction * AHEAD * 45}deg`] }) },
    ],
  });

  return (
    <View className="relative" style={{ width: WIDTH, height: 2 * GAP + BAR }} accessible={false}>
      <AnimatedView
        className="absolute start-0 rounded-[2px] bg-solid"
        style={{ height: BAR, width: WIDTH, top: 0, ...turnAbout(1) }}
      />
      <AnimatedView
        className="absolute start-0 rounded-[2px] bg-solid"
        style={{
          height: BAR,
          top: GAP,
          width: turn.interpolate({ inputRange: [0, 1], outputRange: [WIDTH, 0] }),
          opacity: turn.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        }}
      />
      <AnimatedView
        className="absolute start-0 rounded-[2px] bg-solid"
        style={{ height: BAR, width: WIDTH, top: 2 * GAP, ...turnAbout(-1) }}
      />
    </View>
  );
}
