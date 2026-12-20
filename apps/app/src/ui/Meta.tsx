import { Fragment } from 'react';
import { View } from 'react-native';
import { Txt, type TxtSize } from './Txt';

/** A quiet line of facts separated by dots: "#Tech · dalia_n · 147 arguments". Empty facts are skipped. */
export function Meta({
  items,
  size = 11,
  tone = 'ink2',
  className = '',
}: {
  items: (string | false | null)[];
  size?: TxtSize;
  tone?: 'ink' | 'ink2' | 'ink3';
  className?: string;
}) {
  const parts = items.filter((item): item is string => !!item);
  return (
    <View className={`flex-row flex-wrap items-center gap-1.5 ${className}`}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 ? (
            <Txt size={size} tone="ink3">
              ·
            </Txt>
          ) : null}
          <Txt size={size} tone={tone} auto>
            {part}
          </Txt>
        </Fragment>
      ))}
    </View>
  );
}
