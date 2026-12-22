import { Stack } from 'expo-router';
import { AppShell } from '../../src/shell/AppShell';

/** Every screen that sits inside the header and the section menu. */
export default function AppLayout() {
  return (
    <AppShell>
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
    </AppShell>
  );
}
