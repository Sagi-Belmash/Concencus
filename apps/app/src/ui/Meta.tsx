import { Fragment, type ReactNode } from 'react';
import { View } from 'react-native';
import { Txt, type TxtSize } from './Txt';

/**
 * A quiet line of facts separated by dots: "#Tech · dalia_n · 147 arguments".
 * Empty facts are skipped. Anything that is not a string, such as a tag chip,
 * is placed in the line as it is.
 */
export function Meta({
  items,
  size = 11,
  tone = 'ink2',
  className = '',
}: {
  items: ReactNode[];
  size?: TxtSize;
  tone?: 'ink' | 'ink2' | 'ink3';
  className?: string;
}) {
  const parts = items.filter((item) => !!item);
  return (
    <View className={`flex-row flex-wrap items-center gap-1.5 ${className}`}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 ? (
            <Txt size={size} tone="ink3">
              ·
            </Txt>
          ) : null}
          {typeof part === 'string' ? (
            <Txt size={size} tone={tone} auto>
              {part}
            </Txt>
          ) : (
            part
          )}
        </Fragment>
      ))}
    </View>
  );
}
