import { View } from 'react-native';

/** The line between two groups of the account menu. The first hugs the user block above it. */
export function MenuRule({ first }: { first?: boolean }) {
  return <View className={`mx-0.5 h-[1px] bg-line ${first ? 'mb-1.5' : 'my-1.5'}`} />;
}
