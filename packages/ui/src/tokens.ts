// Tokens that live in code rather than CSS. The colour tokens are CSS variables
// in apps/app/global.css, mapped onto class names by apps/app/tailwind.config.js.

export const motion = {
  /** Press-and-hold that casts a first vote. The fill circle takes exactly this long. */
  holdMs: 900,
  /** Springs, not canned easing: a spring is already moving on its first frame. */
  snappyMs: 280,
  smoothMs: 440,
  bouncyMs: 560,
  /** A count rolls to its new value rather than jumping. */
  countRollMs: 560,
  toastMs: 2600,
} as const;

export type ThemePreference = 'system' | 'light' | 'dark';
