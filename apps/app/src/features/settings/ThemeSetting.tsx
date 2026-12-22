import { View } from 'react-native';
import type { ThemePreference } from '@consensus/ui';
import { useTheme } from '../../theme';
import { Segmented } from '../../ui/Segmented';
import { Txt } from '../../ui/Txt';

const CHOICES: { key: ThemePreference; label: string }[] = [
  { key: 'system', label: 'Match system' },
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
];

/** Settings: how the app looks. Follows the device until told otherwise. */
export function ThemeSetting() {
  const { preference, setPreference } = useTheme();

  return (
    <View className="flex-row flex-wrap items-center gap-5 pt-4">
      <View className="min-w-0 flex-[1_1_240px]">
        <Txt size={14} tone="ink">
          Theme
        </Txt>
        <Txt size={12} tone="ink3" auto className="mt-1 max-w-[460px] leading-[18px]">
          Match system follows your device. Both sides keep equal weight in either.
        </Txt>
      </View>
      <Segmented size="md" label="Theme" options={CHOICES} value={preference} onChange={setPreference} />
    </View>
  );
}
