import { END_OPTIONS, type EndOption } from '@consensus/shared';
import { Pressable, View } from 'react-native';
import { endsAtFor } from '../../lib/endDate';
import { Txt } from '../../ui/Txt';

type Props = { value: EndOption; onChange: (value: EndOption) => void };

// Spelled out: Tailwind only builds the class names it can see in the source.
const LABEL: Record<EndOption, string> = { none: 'No end date', '1d': '1 day', '3d': '3 days', '7d': '7 days', '30d': '30 days' };

const when = (d: Date) => d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** "How long it runs": the five lengths a debate can be. */
export function EndDatePicker({ value, onChange }: Props) {
  // Read every render: the form stays mounted and the server measures endsIn from submit time.
  const endsAt = endsAtFor(value, new Date());

  return (
    <View>
      <Txt size={13} weight="medium" tone="ink" className="mb-1.5">
        How long it runs
      </Txt>
      <View className="flex-row flex-wrap gap-1.5" accessibilityRole="radiogroup" accessibilityLabel="How long it runs">
        {END_OPTIONS.map((option) => {
          const on = option === value;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(option)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              className={`h-[30px] flex-row items-center rounded-[9px] px-3 ${on ? 'bg-solid' : 'border border-border bg-transparent'}`}
            >
              <Txt size={12} weight="medium" tone={on ? 'onA' : 'ink2'}>
                {LABEL[option]}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      <Txt size={12} tone="ink3" auto className="mt-2 leading-[18px]">
        {endsAt
          ? `Closes ${when(endsAt)}. After that, the debate is read-only and shows the final result.`
          : 'People can vote and change their minds with no deadline.'}
      </Txt>
    </View>
  );
}
