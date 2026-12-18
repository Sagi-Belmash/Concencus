import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { TAB_ACTIVE, TAB_INACTIVE } from '../lib/tokens';
import { TabIcon } from './TabIcon';

type ScreenOptions = NonNullable<ComponentProps<typeof Tabs>['screenOptions']>;
type Options = Exclude<ScreenOptions, (...args: never[]) => unknown>;

const ICONS: Record<string, 'feed' | 'new' | 'profile'> = { index: 'feed', new: 'new', profile: 'profile' };

export function tabScreenOptions({ route }: { route: { name: string } }): Options {
  const icon = ICONS[route.name];
  return {
    headerTitleAlign: 'center',
    tabBarActiveTintColor: TAB_ACTIVE,
    tabBarInactiveTintColor: TAB_INACTIVE,
    tabBarIcon: icon ? ({ color }) => <TabIcon name={icon} color={color} /> : undefined,
  };
}
