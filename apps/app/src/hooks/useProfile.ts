import { useQuery } from '@tanstack/react-query';
import { qk } from '../api/queryKeys';
import { getProfile } from '../api/users';

export function useProfile(username: string) {
  return useQuery({ queryKey: qk.profile(username), queryFn: () => getProfile(username), enabled: !!username });
}
