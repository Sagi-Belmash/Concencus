import { Platform, View } from 'react-native';
import { IconNative } from './IconNative';
import { iconSvg } from './iconSvg';
import type { IconProps } from './iconTypes';

export type { IconName, IconProps } from './iconTypes';

/** A line icon in `currentColor`: give it a text class for its colour. */
export function Icon({ name, size = 16, className, filled = false, style }: IconProps) {
  return (
    <View className={className} style={[{ width: size, height: size }, style]} accessible={false}>
      {Platform.OS === 'web' ? iconSvg(name, size, filled) : <IconNative name={name} size={size} className={className} />}
    </View>
  );
}
