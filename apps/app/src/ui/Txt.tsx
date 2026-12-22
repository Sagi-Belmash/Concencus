import { Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

/** The design's own sizes, in px. Each carries a line height that suits it. */
export type TxtSize = 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 30 | 32 | 34 | 38;

export type Tone =
  | 'ink'
  | 'ink2'
  | 'ink3'
  | 'solid'
  | 'onSolid'
  | 'onA'
  | 'onB'
  | 'sideA'
  | 'sideB'
  | 'danger'
  | 'ok'
  | 'flame'
  | 'onGreyed'
  | 'onWash';

export type Weight = 'normal' | 'medium' | 'semibold' | 'bold';

// Spelled out one by one: Tailwind only builds the class names it can see in the source.
const SIZES: Record<TxtSize, string> = {
  9: 'text-9',
  10: 'text-10',
  11: 'text-11',
  12: 'text-12',
  13: 'text-13',
  14: 'text-14',
  15: 'text-15',
  16: 'text-16',
  17: 'text-17',
  18: 'text-18',
  19: 'text-19',
  20: 'text-20',
  21: 'text-21',
  22: 'text-22',
  23: 'text-23',
  24: 'text-24',
  25: 'text-25',
  26: 'text-26',
  27: 'text-27',
  28: 'text-28',
  30: 'text-30',
  32: 'text-32',
  34: 'text-34',
  38: 'text-38',
};

const TONES: Record<Tone, string> = {
  ink: 'text-ink',
  ink2: 'text-ink2',
  ink3: 'text-ink3',
  solid: 'text-solid',
  onSolid: 'text-onSolid',
  onA: 'text-onA',
  onB: 'text-onB',
  sideA: 'text-sideA',
  sideB: 'text-sideBEdge',
  danger: 'text-danger',
  ok: 'text-ok',
  flame: 'text-flame',
  onGreyed: 'text-onGreyed',
  onWash: 'text-onWash',
};

const WEIGHTS: Record<Weight, string> = {
  normal: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
};

export interface TxtProps extends Omit<TextProps, 'style'> {
  size?: TxtSize;
  tone?: Tone;
  weight?: Weight;
  /** Text a person wrote: let the platform pick the writing direction. */
  auto?: boolean;
  /** A heading of that level, the way the design marks its titles with h1–h3. */
  heading?: 1 | 2 | 3 | 4 | 5 | 6;
  className?: string;
  style?: StyleProp<TextStyle>;
}

/** The one way the app sets type. Native text has no inherited colour or size, so every piece states both. */
export function Txt({ size = 13, tone = 'ink', weight, auto, heading, className = '', style, ...rest }: TxtProps) {
  // The web gives every text its own default font, so the family cannot be left to the root.
  const classes = ['font-sans', SIZES[size], TONES[tone], weight ? WEIGHTS[weight] : '', className].filter(Boolean).join(' ');
  const mark = heading ? ({ accessibilityRole: 'header', 'aria-level': heading } as object) : {};
  return <Text {...mark} className={classes} style={[auto ? { writingDirection: 'auto' } : null, style]} {...rest} />;
}
