import { Tabs } from 'expo-router';
import { tabScreenOptions } from '../../src/components/tabScreenOptions';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: 'Feed', headerTitle: 'Consensus' }} />
      <Tabs.Screen name="new" options={{ title: 'New debate' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
