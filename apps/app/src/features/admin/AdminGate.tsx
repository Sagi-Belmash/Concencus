import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { errorText } from '../../api/errors';
import { USE_MOCKS } from '../../api/config';
import { RequireAuth } from '../../auth';
import { useMe } from '../../hooks/useMe';
import { EmptyState } from '../../ui/EmptyState';
import { Loading } from '../../ui/Feedback';
import { Page } from '../../ui/Page';

/** Web only, signed in, moderator or admin. The API checks the role again on every call. */
export function AdminGate({ children }: { children: ReactNode }) {
  if (Platform.OS !== 'web') {
    return (
      <Page width="form">
        <EmptyState title="Moderation is web only" body="Open the moderation console in a browser." />
      </Page>
    );
  }
  if (USE_MOCKS) {
    return (
      <Page width="form">
        <EmptyState title="Moderation needs the real API" body="This build runs on demo data. Start it with EXPO_PUBLIC_USE_MOCKS=false to use the console." />
      </Page>
    );
  }
  return (
    <RequireAuth>
      <RoleCheck>{children}</RoleCheck>
    </RequireAuth>
  );
}

function RoleCheck({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me.isPending) return <Loading />;
  if (me.isError) {
    return (
      <Page width="form">
        <EmptyState title="Couldn't load your account" body={errorText(me.error)} actionLabel="Try again" onAction={() => void me.refetch()} />
      </Page>
    );
  }
  if (me.data.role !== 'moderator' && me.data.role !== 'admin') {
    return (
      <Page width="form">
        <EmptyState title="Moderators only" body="This console is for moderators and admins." />
      </Page>
    );
  }
  return <>{children}</>;
}
