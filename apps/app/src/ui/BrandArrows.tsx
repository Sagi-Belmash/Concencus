import { createElement } from 'react';
import { Platform } from 'react-native';
import { ARROWS_MARKUP, ARROWS_VIEWBOX } from './brand';

/** The sign-in page's backdrop: the brand's two opposing arrows, in the two side colours. Web only. */
export function BrandArrows({ width }: { width: number }) {
  if (Platform.OS !== 'web') return null;
  // The mark is the prototype's own artwork: a build-time constant, never user content.
  return createElement('svg', {
    viewBox: ARROWS_VIEWBOX,
    width,
    height: (width * 710) / 978,
    style: { display: 'block' },
    dangerouslySetInnerHTML: { __html: ARROWS_MARKUP },
  });
}
