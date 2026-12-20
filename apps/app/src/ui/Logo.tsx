import { createElement } from 'react';
import { Platform, View } from 'react-native';
import { Txt } from './Txt';
import { LOGO_MARKUP, LOGO_VIEWBOX } from './brand';

/** The mark on native: two opposing shapes in the two side colours. */
function LogoMark() {
  return (
    <View className="h-[18px] w-[18px]" accessible={false}>
      <View className="absolute start-0 top-0 h-[11px] w-[11px] rotate-45 rounded-[2px] bg-sideA" />
      <View className="absolute end-0 bottom-0 h-[11px] w-[11px] rotate-45 rounded-[2px] bg-sideB" />
    </View>
  );
}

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
