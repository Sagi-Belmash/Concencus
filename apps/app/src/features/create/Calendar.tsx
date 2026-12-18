import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { monthGrid, sameDay, startOfDay } from '../../lib/endDate';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

type Props = { value: Date | null; marked?: Date | null; min: Date; max: Date; onChange: (d: Date) => void };

export function Calendar({ value, marked, min, max, onChange }: Props) {
  const [cursor, setCursor] = useState(() => {
    const d = value ?? min;
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const first = new Date(cursor.year, cursor.month, 1);
  const canPrev = first > min;
  const canNext = new Date(cursor.year, cursor.month + 1, 1) <= max;
  const step = (n: number) => {
    const d = new Date(cursor.year, cursor.month + n, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  };
  const lo = startOfDay(min);
  const hi = startOfDay(max);

  return (
    <View className="w-full max-w-sm gap-2 rounded-xl border border-border bg-bg p-3">
      <View className="flex-row items-center justify-between">
        <Pressable onPress={() => step(-1)} disabled={!canPrev} accessibilityRole="button" accessibilityLabel="Previous month" className="px-3 py-1">
          <Text className={`text-lg font-bold ${canPrev ? 'text-fg' : 'text-border'}`}>‹</Text>
        </Pressable>
        <Text className="text-base font-semibold text-fg">
          {first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </Text>
        <Pressable onPress={() => step(1)} disabled={!canNext} accessibilityRole="button" accessibilityLabel="Next month" className="px-3 py-1">
          <Text className={`text-lg font-bold ${canNext ? 'text-fg' : 'text-border'}`}>›</Text>
        </Pressable>
      </View>

      <View className="flex-row">
        {WEEKDAYS.map((w, i) => (
          <Text key={i} className="flex-1 text-center text-xs font-semibold text-muted">
            {w}
          </Text>
        ))}
      </View>

      <View className="flex-row flex-wrap">
        {monthGrid(cursor.year, cursor.month).map((d, i) => {
          if (!d) return <View key={i} className="aspect-square w-[14.28%]" />;
          const enabled = d >= lo && d <= hi;
          const selected = value !== null && sameDay(d, value);
          const isMarked = !selected && marked != null && sameDay(d, marked);
          return (
            <View key={i} className="aspect-square w-[14.28%] p-0.5">
              <Pressable
                onPress={() => onChange(d)}
                disabled={!enabled}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: !enabled }}
                accessibilityLabel={d.toDateString()}
                className={`flex-1 items-center justify-center rounded-full ${selected ? 'bg-primary' : isMarked ? 'border-2 border-primary' : ''}`}
              >
                <Text className={`text-sm ${selected ? 'font-bold text-onPrimary' : enabled ? 'text-fg' : 'text-border'}`}>
                  {d.getDate()}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}
