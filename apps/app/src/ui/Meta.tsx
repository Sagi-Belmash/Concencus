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
    <View className={`flex-row flex-wrap items-center gap-[7px] ${className}`}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {/* A dot sits in the tone of its line, never louder than the facts it separates. */}
          {i > 0 ? (
            <Txt size={size} tone={tone}>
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
