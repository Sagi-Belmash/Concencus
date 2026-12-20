import { View } from 'react-native';
import { Txt } from '../../ui/Txt';

/** A line of a settings page that can only be looked at: "Email: maya@example.com". */
export function SettingRow({ label, value, last = false }: { label: string; value: string | null; last?: boolean }) {
  return (
    <View className={`flex-row flex-wrap items-center gap-5 py-4 ${last ? '' : 'border-b border-line'}`} accessible accessibilityLabel={`${label}: ${value ?? 'none'}`}>
      <Txt size={14} tone="ink" auto className="min-w-0 flex-1">
        {label}
      </Txt>
      <Txt size={13} tone="ink3" auto numberOfLines={1}>
        {value ?? '—'}
      </Txt>
    </View>
  );
}
