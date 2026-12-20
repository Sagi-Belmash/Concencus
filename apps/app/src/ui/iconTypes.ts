import type { StyleProp, ViewStyle } from 'react-native';

/** Line icons, 1.5px strokes on a 24-grid, drawn from the v3 prototype. */
export type IconName =
  | 'search'
  | 'swap'
  | 'reply'
  | 'bolt'
  | 'share'
  | 'bookmark'
  | 'flag'
  | 'chevronLeft'
  | 'chevronRight'
  | 'chevronDown'
  | 'image'
  | 'check'
  | 'home'
  | 'trending'
  | 'clock'
  | 'user'
  | 'settings'
  | 'shield'
  | 'sun'
  | 'moon'
  | 'monitor'
  | 'download'
  | 'trash'
  | 'lock'
  | 'plus'
  | 'close'
  | 'edit'
  | 'info';

export interface IconProps {
  name: IconName;
  /** Edge length in px. The stroke scales with it. */
  size?: number;
  /** Colour, as a text class: the icon is drawn in `currentColor`. */
  className?: string;
  style?: StyleProp<ViewStyle>;
}
