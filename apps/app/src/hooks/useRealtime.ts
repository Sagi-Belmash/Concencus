import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { getSocketManager } from '../realtime/client';

const noopSubscribe = () => () => {};
const notConnected = () => false;

/**
 * Live updates for one debate over `/v1/ws`: counts, mind-change counter, new arguments, close.
 * Returns `connected`; while false the caller should poll (see useDebate).
 * With EXPO_PUBLIC_USE_MOCKS=true there is no socket and `connected` stays false.
 */
export function useRealtime(debateId: string): { connected: boolean } {
  const qc = useQueryClient();
  const manager = getSocketManager(qc);

  useEffect(() => {
    if (!manager || !debateId) return;
    return manager.subscribe(debateId);
  }, [manager, debateId]);

  const connected = useSyncExternalStore(
    manager ? manager.onStatus : noopSubscribe,
    manager ? manager.isConnected : notConnected,
    notConnected,
  );
  return { connected };
}
