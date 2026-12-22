import { View } from 'react-native';
import { Spinner } from './Spinner';
import { Txt } from './Txt';

/** A page on its way: the spinner alone, with a word for anyone waiting. */
export function Loading({ label }: { label?: string }) {
  return (
    <View className="flex-1 flex-col items-center justify-center gap-3 p-10">
      <Spinner size={18} />
      {label ? (
        <Txt size={13} tone="ink3">
          {label}
        </Txt>
      ) : null}
    </View>
  );
}
