import type { ReactNode } from 'react';
import { Text } from 'react-native';

type Props = { focused: boolean; children: ReactNode };

export function TabLabel({ focused, children }: Props) {
  return <Text className={`text-xs font-medium ${focused ? 'text-primary' : 'text-muted'}`}>{children}</Text>;
}
