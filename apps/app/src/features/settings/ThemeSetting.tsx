import { Pressable, View } from 'react-native';
import type { ThemePreference } from '@consensus/ui';
import { useTheme } from '../../theme';
import { Icon, type IconName } from '../../ui/Icon';
import { Txt } from '../../ui/Txt';

const CHOICES: { key: ThemePreference; icon: IconName; label: string }[] = [
  { key: 'system', icon: 'monitor', label: 'Match system' },
  { key: 'light', icon: 'sun', label: 'Light' },
  { key: 'dark', icon: 'moon', label: 'Dark' },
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
      <View className="flex-row flex-wrap gap-[3px] rounded-[10px] border border-line bg-raised p-[3px]" accessibilityRole="radiogroup" accessibilityLabel="Theme">
        {CHOICES.map((choice) => {
          const on = choice.key === preference;
          return (
            <Pressable
              key={choice.key}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => setPreference(choice.key)}
              className={`h-[30px] flex-row items-center gap-[6px] rounded-[8px] px-3 ${on ? 'bg-card' : 'bg-transparent'}`}
            >
              <Icon name={choice.icon} size={14} className={on ? 'text-ink' : 'text-ink3'} />
              <Txt size={12} weight="medium" tone={on ? 'ink' : 'ink2'}>
                {choice.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
