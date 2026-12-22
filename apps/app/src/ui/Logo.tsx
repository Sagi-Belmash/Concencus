import { createElement } from 'react';
import { Platform, View } from 'react-native';
import { Txt } from './Txt';
import { LogoMark } from './LogoMark';
import { LOGO_MARKUP, LOGO_VIEWBOX } from './brand';

/** The wordmark: the design's own artwork on the web, the mark and the name on native. */
export function Logo({ height = 23 }: { height?: number }) {
  if (Platform.OS === 'web') {
    // The wordmark is the prototype's own artwork: a build-time constant, never user content.
    // Its colours are the design's variables, so it follows the theme.
    return createElement('svg', {
      viewBox: LOGO_VIEWBOX,
      width: (height * 5046) / 740,
      height,
      style: { display: 'block' },
      dangerouslySetInnerHTML: { __html: LOGO_MARKUP },
    });
  }
  return (
    <View className="flex-row items-center gap-[9px]" accessible={false}>
      <LogoMark />
      <Txt size={21} weight="bold" tone="solid" className="tracking-[-0.03em]">
        consensus
      </Txt>
    </View>
  );
}
