import { cssInterop } from 'nativewind';
import { Animated, Pressable } from 'react-native';

/**
 * Animated building blocks that also take NativeWind classes.
 *
 * `Animated.View` and friends wrap a component without knowing about
 * `className`, so a class on them is silently dropped and the element draws
 * with nothing: no size, no colour, no border. Each of these is registered with
 * the styling runtime once, here, so import them instead of `Animated.View`.
 */
export const AnimatedView = cssInterop(Animated.View, { className: 'style' });
export const AnimatedText = cssInterop(Animated.Text, { className: 'style' });
export const AnimatedPressable = cssInterop(Animated.createAnimatedComponent(Pressable), { className: 'style' });
