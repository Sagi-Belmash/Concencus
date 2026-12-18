import { useQuery } from '@tanstack/react-query';
import { qk } from '../api/queryKeys';
import { getMe } from '../api/users';
import { useAuthState } from '../auth';

export function useMe() {
  const { signedIn } = useAuthState();
  return useQuery({ queryKey: qk.me, queryFn: getMe, enabled: signedIn });
}
