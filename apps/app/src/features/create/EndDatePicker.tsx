import { END_OPTIONS, type EndOption } from '@consensus/shared';
import { Pressable, Text, View } from 'react-native';

const LABELS: Record<EndOption, string> = { none: 'No end', '1d': '1 day', '3d': '3 days', '7d': '7 days', '30d': '30 days' };

type Props = { value: EndOption; onChange: (v: EndOption) => void };

export function EndDatePicker({ value, onChange }: Props) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-semibold text-fg">Ends</Text>
      <View className="flex-row flex-wrap gap-2">
        {END_OPTIONS.map((o) => {
          const active = o === value;
          return (
            <Pressable
              key={o}
              onPress={() => onChange(o)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              className={`rounded-lg border px-3 py-1.5 ${active ? 'border-primary bg-primary' : 'border-border bg-bg'}`}
            >
              <Text className={`text-sm font-medium ${active ? 'text-onPrimary' : 'text-fg'}`}>{LABELS[o]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
