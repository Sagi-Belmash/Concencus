import { END_OPTIONS, type EndOption } from '@consensus/shared';
import { View } from 'react-native';
import { Button } from '../../ui/Button';
import { Txt } from '../../ui/Txt';

type Props = { value: EndOption; onChange: (value: EndOption) => void; endsAt: Date | null };

// Spelled out: Tailwind only builds the class names it can see in the source.
const LABEL: Record<EndOption, string> = { none: 'No end date', '1d': '1 day', '3d': '3 days', '7d': '7 days', '30d': '30 days' };

const when = (d: Date) => d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** "How long it runs": the five lengths a debate can be. */
export function EndDatePicker({ value, onChange, endsAt }: Props) {
  return (
    <View>
      <Txt size={12} weight="medium" tone="ink2" className="mb-[7px]">
        How long it runs
      </Txt>
      <View className="flex-row flex-wrap gap-2">
        {END_OPTIONS.map((option) => {
          const on = option === value;
          return (
            <Button
              key={option}
              label={LABEL[option]}
              variant={on ? 'solid' : 'outline'}
              accessibilityState={{ selected: on }}
              onPress={() => onChange(option)}
            />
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
