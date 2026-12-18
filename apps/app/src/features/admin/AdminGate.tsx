import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { errorText } from '../../api/errors';
import { USE_MOCKS } from '../../api/config';
import { RequireAuth } from '../../auth';
import { useMe } from '../../hooks/useMe';
import { StateView } from '../profile/StateView';

/** Web only, signed in, moderator or admin. The API checks the role again on every call. */
export function AdminGate({ children }: { children: ReactNode }) {
  if (Platform.OS !== 'web') return <StateView message="The moderation console is web only." />;
  if (USE_MOCKS) return <StateView message="The moderation console needs the real API (EXPO_PUBLIC_USE_MOCKS=false)." />;
  return (
    <RequireAuth>
      <RoleCheck>{children}</RoleCheck>
    </RequireAuth>
  );
}

function RoleCheck({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me.isPending) return <StateView loading />;
  if (me.isError) return <StateView message={errorText(me.error)} onRetry={() => void me.refetch()} />;
  if (me.data.role !== 'moderator' && me.data.role !== 'admin') {
    return <StateView message="Moderators only." />;
  }
  return <>{children}</>;
}
