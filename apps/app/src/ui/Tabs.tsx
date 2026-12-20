import { Pressable, ScrollView, View } from 'react-native';
import { Txt, type Weight } from './Txt';

export interface TabItem<K extends string = string> {
  key: K;
  label: string;
}

/** Text tabs with a rule under the one you are on. Scrolls sideways when there are many. */
export function UnderlineTabs<K extends string>({
  tabs,
  value,
  onChange,
  label,
  breakAfter,
  className = '',
}: {
  tabs: readonly TabItem<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Read out by screen readers. */
  label: string;
  /** A short rule stands after this tab, between two groups of tabs. */
  breakAfter?: K;
  className?: string;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className={`border-b border-line ${className}`}
      contentContainerClassName="items-end"
      accessibilityRole="tablist"
      accessibilityLabel={label}
    >
      {tabs.map((tab) => {
        const on = tab.key === value;
        return (
          <View key={tab.key} className="flex-shrink-0 flex-row">
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(tab.key)}
              className={`me-6 h-[38px] flex-shrink-0 flex-row items-center border-b-2 px-0.5 ${on ? 'border-solid' : 'border-transparent'}`}
            >
              <Txt size={13} weight={(on ? 'semibold' : 'normal') as Weight} tone={on ? 'ink' : 'ink3'} numberOfLines={1}>
                {tab.label}
              </Txt>
            </Pressable>
            {tab.key === breakAfter ? <View className="mb-[11px] me-6 h-[16px] w-[1px] flex-shrink-0 bg-line" /> : null}
          </View>
        );
      })}
    </ScrollView>
  );
}

/** A pill that holds two or three short choices: Top / New / Persuasive. */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
  label,
  size = 'sm',
  className = '',
}: {
  options: readonly TabItem<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Read out by screen readers. */
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <View className={`flex-row flex-wrap gap-[3px] rounded-[10px] border border-line bg-raised p-[3px] ${className}`} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option) => {
        const on = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(option.key)}
            className={`items-center justify-center rounded-[8px] px-3 ${size === 'sm' ? 'h-[28px]' : 'h-[30px]'} ${on ? 'bg-card' : 'bg-transparent'}`}
          >
            <Txt size={12} weight="medium" tone={on ? 'ink' : 'ink2'} numberOfLines={1}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
