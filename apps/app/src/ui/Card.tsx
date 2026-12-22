import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

// Spelled out: Tailwind only builds the class names it can see in the source.
const PAD: Record<number, string> = {
  0: 'p-0',
  14: 'p-[14px]',
  16: 'p-4',
  18: 'p-[18px]',
  20: 'p-5',
  22: 'p-[22px]',
  24: 'p-6',
  26: 'p-[26px]',
  30: 'p-[30px]',
};

export interface CardProps {
  children: ReactNode;
  /** Inner padding in px, one of the design's own values. */
  padding?: keyof typeof PAD;
  radius?: 14 | 16 | 18;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/** A white surface on the page colour. Radius 16 is the page card, 14 the smaller ones. */
export function Card({ children, padding = 20, radius = 16, className = '', style }: CardProps) {
  return (
    <View
      className={`border border-line bg-card ${radius === 14 ? 'rounded-[14px]' : radius === 18 ? 'rounded-[18px]' : 'rounded-[16px]'} ${PAD[padding]} ${className}`}
      style={style}
    >
      {children}
    </View>
  );
}
