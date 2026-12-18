import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getSocketManager } from '../realtime/client';

const noopSubscribe = () => () => {};
const notConnected = () => false;

/**
 * Live updates for one debate over `/v1/ws`: counts, mind-change counter, new arguments, close.
 * Returns `connected`: true once the server has confirmed this debate's subscription.
 * While false (socket down, not yet confirmed, or over the per-socket cap) the caller should poll.
 * With EXPO_PUBLIC_USE_MOCKS=true there is no socket and `connected` stays false.
 */
export function useRealtime(debateId: string): { connected: boolean } {
  const qc = useQueryClient();
  const manager = getSocketManager(qc);

  useEffect(() => {
    if (!manager || !debateId) return;
    return manager.subscribe(debateId);
  }, [manager, debateId]);

  const isLive = useCallback(() => (manager ? manager.isLive(debateId) : false), [manager, debateId]);
  const connected = useSyncExternalStore(manager ? manager.onStatus : noopSubscribe, isLive, notConnected);
  return { connected };
}
