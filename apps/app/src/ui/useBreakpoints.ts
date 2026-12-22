import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

export interface Breakpoints {
  width: number;
  /** Wide enough for the section menu to sit beside the page. */
  wide: boolean;
  /** A feed row stacks its text above its answers. */
  compact: boolean;
  /** The header drops its words and keeps its icons. */
  narrow: boolean;
}

/** The prototype's own breaks: 900 for the menu, 700 for a feed row, 680 for the header. */
export function useBreakpoints(): Breakpoints {
  const { width } = useWindowDimensions();
  return useMemo(
    () => ({ width, wide: width > 900, compact: width <= 700, narrow: width <= 680 }),
    [width],
  );
}
