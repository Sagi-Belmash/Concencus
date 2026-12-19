import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { TabIcon } from './TabIcon';
import { TabLabel } from './TabLabel';

type ScreenOptions = NonNullable<ComponentProps<typeof Tabs>['screenOptions']>;
type Options = Exclude<ScreenOptions, (...args: never[]) => unknown>;

const ICONS: Record<string, 'feed' | 'new' | 'profile'> = { index: 'feed', new: 'new', profile: 'profile' };

export function tabScreenOptions({ route }: { route: { name: string } }): Options {
  const icon = ICONS[route.name];
  return {
    headerTitleAlign: 'center',
    // Token classes instead of tint colors: no hard-coded hex values (CLAUDE.md §8).
    tabBarLabel: ({ focused, children }) => <TabLabel focused={focused}>{children}</TabLabel>,
    tabBarIcon: icon ? ({ focused }) => <TabIcon name={icon} focused={focused} /> : undefined,
  };
}
