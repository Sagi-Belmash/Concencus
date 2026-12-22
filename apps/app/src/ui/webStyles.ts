import { Platform, type ViewStyle } from 'react-native';
import type { Side } from '@consensus/shared';

/** Style keys react-native-web understands but the native style types do not. */
interface WebOnlyStyle {
  backgroundColor?: string;
  backgroundImage?: string;
  filter?: string;
  backdropFilter?: string;
  boxShadow?: string;
  cursor?: string;
  scrollbarWidth?: string;
  transition?: string;
}

/**
 * Native cannot draw gradients, blur or glass, so it gets nothing and keeps the
 * background colour set beside them. The colours inside are the design's own
 * variables, so they follow the theme.
 */
export function webStyle(style: WebOnlyStyle): ViewStyle | undefined {
  return Platform.OS === 'web' ? (style as unknown as ViewStyle) : undefined;
}

/** A card you have answered on glows in your side's colour, from its far top corner. */
export const cardGlowStyle = (side: Side) =>
  webStyle({
    backgroundImage: `radial-gradient(135% 105% at 100% 0%, var(--glow${side}) 0%, rgba(255, 255, 255, 0) 72%)`,
  });

/** An argument is marked by light, not a line: side A from the start corner, side B from the end. */
export const argGlowStyle = (side: Side) =>
  webStyle({
    backgroundImage: `radial-gradient(145% 115% at ${side === 'A' ? '0%' : '100%'} 0%, var(--argGlow${side}) 0%, rgba(255, 255, 255, 0) 82%)`,
  });

/** A reply under the featured debate: the same light as an argument, in a smaller block. */
export const replyGlowStyle = (side: Side) =>
  webStyle({
    backgroundImage: `radial-gradient(155% 130% at ${side === 'A' ? '0%' : '100%'} 0%, var(--argGlow${side}) 0%, rgba(255, 255, 255, 0) 80%)`,
  });

/** An argument the reader credited keeps a quiet ring, in ink thinned over the page. */
export const creditedRingStyle = () => webStyle({ boxShadow: '0 0 0 2px var(--inkTint)' });

/** A chosen control gets the same thin ink shadow on the web; native has no colour for it. */
export const pillShadowStyle = () => webStyle({ boxShadow: '0 1px 2px var(--inkTint)' });

/** The composer, while it has the focus, wears a second hairline of the border colour. */
export const focusRingStyle = (colour: string) => webStyle({ boxShadow: `0 0 0 1px ${colour}` });

/** A side nobody has taken is its own colour thinned over the page, with a lit top edge. */
export const tileGlassStyle = (side: Side) =>
  webStyle({
    boxShadow: `inset 0 1px 0 var(--washLit${side}), inset 0 0 0 1px var(--washRing${side})`,
    backdropFilter: 'blur(14px) saturate(160%)',
  });

/** Behind "Answer first": the arguments are there, but unreadable until you pick a side. */
export const blurStyle = (px: number) => webStyle({ filter: `blur(${px}px)` });

/** The veil over the blurred arguments, fading from the page colour into the page. */
export const gateFadeStyle = () =>
  webStyle({
    backgroundImage: 'linear-gradient(to bottom, var(--groundFade) 0%, var(--ground) 48%, var(--ground) 100%)',
  });

export const pointerStyle = (on: boolean) => webStyle({ cursor: on ? 'pointer' : 'default' });

/** The sign-in panel carries a soft light that follows the pointer across it. */
export const panelLightStyle = () =>
  webStyle({
    backgroundImage:
      'radial-gradient(220px 220px at var(--mx, 50%) var(--my, 0%), var(--inkTint), transparent 70%)',
  });
