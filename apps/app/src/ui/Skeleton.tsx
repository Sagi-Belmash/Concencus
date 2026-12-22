import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { AnimatedView } from './animated';

/**
 * A soft block in the shape of the thing that is loading. On the web a band
 * of light sweeps across it (the rule is in the page shell, public/index.html);
 * native cannot draw that, so there the block breathes instead.
 */
export function Skeleton({ className = '', style, children }: { className?: string; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const pulse = useRef(new Animated.Value(0.55)).current;
  const web = Platform.OS === 'web';

  useEffect(() => {
    if (web) return;
    const step = (toValue: number) =>
      Animated.timing(pulse, { toValue, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(1), step(0.55)]));
    loop.start();
    return () => loop.stop();
  }, [pulse, web]);

  return (
    <AnimatedView className={`bg-raised ${web ? 'shimmer' : ''} ${className}`} style={[style, web ? null : { opacity: pulse }]} accessible={false}>
      {children}
    </AnimatedView>
  );
}
