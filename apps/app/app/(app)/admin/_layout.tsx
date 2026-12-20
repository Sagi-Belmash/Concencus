import { Stack } from 'expo-router';
import { AdminGate } from '../../../src/features/admin/AdminGate';

/** Every /admin screen: web only, moderator/admin only. */
export default function AdminLayout() {
  return (
    <AdminGate>
      <Stack screenOptions={{ headerShown: false }} />
    </AdminGate>
  );
}
