import { Pressable, View } from 'react-native';
import { Txt } from './Txt';
import type { TabItem } from './UnderlineTabs';
import { pillShadowStyle } from './webStyles';

export interface SegmentedProps<K extends string> {
  options: readonly TabItem<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Read out by screen readers. */
  label: string;
  size?: 'sm' | 'md';
  /**
   * `bordered` stands on its own, in a bar: a rule round it and a shadow under the choice.
   * `bare` sits on a card next to a heading, the way a sort does: a block of the raised colour and nothing more.
   */
  variant?: 'bordered' | 'bare';
  className?: string;
}

// Spelled out: Tailwind only builds the class names it can see in the source.
const TRACK: Record<NonNullable<SegmentedProps<string>['variant']>, string> = {
  bordered: 'gap-[3px] rounded-[10px] border border-line bg-raised p-[3px]',
  bare: 'gap-[2px] rounded-[10px] bg-raised p-[3px]',
};

/** A pill that holds two or three short choices: Top / New / Persuasive, Match system / Light / Dark. */
export function Segmented<K extends string>({ options, value, onChange, label, size = 'sm', variant = 'bordered', className = '' }: SegmentedProps<K>) {
  return (
    <View className={`flex-row flex-wrap ${TRACK[variant]} ${className}`} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option) => {
        const on = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(option.key)}
            className={`items-center justify-center rounded-[8px] px-3 ${size === 'sm' ? 'h-[28px]' : 'h-[30px]'} ${on ? 'bg-card' : 'bg-transparent'}`}
            style={on && variant === 'bordered' ? pillShadowStyle() : undefined}
          >
            <Txt size={12} weight={on || variant === 'bordered' ? 'medium' : 'normal'} tone={on ? 'ink' : variant === 'bare' ? 'ink3' : 'ink2'} numberOfLines={1}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
