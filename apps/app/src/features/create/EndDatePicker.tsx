import type { EndOption } from '@consensus/shared';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { addDays, endOptionFor, endsAtFor, MAX_END_DAYS, sameDay } from '../../lib/endDate';
import { Calendar } from './Calendar';

type Props = { value: EndOption; onChange: (v: EndOption) => void };

const fmt = (d: Date) =>
  d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function EndDatePicker({ value, onChange }: Props) {
  // Read every render: the tab stays mounted and the server measures endsIn from submit time.
  const now = new Date();
  const [picked, setPicked] = useState<Date | null>(null);
  const endsAt = endsAtFor(value, now);
  const hasEnd = value !== 'none';

  const pick = (d: Date) => {
    setPicked(d);
    onChange(endOptionFor(d, new Date()));
  };
  const setHasEnd = (on: boolean) => {
    if (!on) {
      setPicked(null);
      onChange('none');
    } else pick(picked ?? addDays(now, 7));
  };

  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-fg">Voting closes on</Text>
      <View className="flex-row gap-2">
        {([false, true] as const).map((on) => {
          const active = on === hasEnd;
          return (
            <Pressable
              key={String(on)}
              onPress={() => setHasEnd(on)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              className={`rounded-lg border px-3 py-1.5 ${active ? 'border-primary bg-primary' : 'border-border bg-bg'}`}
            >
              <Text className={`text-sm font-medium ${active ? 'text-onPrimary' : 'text-fg'}`}>
                {on ? 'Pick a date' : 'Never — stays open'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {hasEnd ? (
        <>
          <Calendar value={picked} marked={endsAt} min={addDays(now, 1)} max={addDays(now, MAX_END_DAYS)} onChange={pick} />
          {endsAt ? (
            <Text className="text-xs text-muted">
              Closes {fmt(endsAt)}
              {picked && !sameDay(picked, endsAt) ? ', the closest end we support after the day you picked (circled)' : ''}. After that, the debate
              is read-only and shows the final result.
            </Text>
          ) : null}
        </>
      ) : (
        <Text className="text-xs text-muted">People can vote and change their minds with no deadline.</Text>
      )}
    </View>
  );
}
