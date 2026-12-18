import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useAuthState } from '../../auth';
import { USE_MOCKS } from '../config';
import { setMockViewerSignedIn } from './viewer';

/** Keeps the mock layer's idea of "is anyone signed in" in step with auth. Renders nothing. */
export function MockViewerSync() {
  const { signedIn } = useAuthState();
  const queryClient = useQueryClient();
  const changed = useRef(false);
  // Set during render so the first queries of child screens already see the right viewer.
  if (USE_MOCKS && setMockViewerSignedIn(signedIn)) changed.current = true;

  useEffect(() => {
    if (!changed.current) return;
    changed.current = false;
    void queryClient.invalidateQueries();
  }, [signedIn, queryClient]);

  return null;
}
