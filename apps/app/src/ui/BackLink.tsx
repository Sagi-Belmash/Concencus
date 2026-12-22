import { router, type Href } from 'expo-router';
import { Pressable } from 'react-native';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** "‹ Back to feed": the way back at the top of a page that sits on another. */
export function BackLink({ label = 'Back', fallback = '/' }: { label?: string; fallback?: Href }) {
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(fallback));
  return (
    <Pressable
      accessibilityRole="button"
      onPress={goBack}
      // 30px drawn; the press reaches 7px further above and below, to the 44 a finger needs.
      hitSlop={{ top: 7, bottom: 7 }}
      className="-ms-1.5 h-[30px] flex-row items-center gap-1 rounded-[8px] ps-1.5 pe-[10px]"
    >
      <Icon name="chevronLeft" size={14} className="text-ink3" />
      <Txt size={12} tone="ink3">
        {label}
      </Txt>
    </Pressable>
  );
}
