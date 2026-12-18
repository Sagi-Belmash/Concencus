import { router, type Href } from 'expo-router';
import { I18nManager, Pressable, Text } from 'react-native';

type Props = { fallback?: Href };

/** The one back control used by every stacked screen. */
export function BackButton({ fallback = '/' }: Props) {
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(fallback));
  return (
    <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Back" className="flex-row items-center gap-1 py-1 pe-3">
      <Text className="text-2xl leading-6 text-primary">{I18nManager.isRTL ? '›' : '‹'}</Text>
      <Text className="font-semibold text-primary">Back</Text>
    </Pressable>
  );
}
