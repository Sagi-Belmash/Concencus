import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon } from '../ui/Icon';

/** A mark on an argument that is still changing minds: a small flame between the side and the time. */
export function FlameMark({ size = 13, style }: { size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Still changing minds" className="text-flame" style={style}>
      <Icon name="flame" size={size} filled className="text-flame" />
    </View>
  );
}
