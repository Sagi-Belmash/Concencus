import { useQuery } from '@tanstack/react-query';
import { qk } from '../api/queryKeys';
import { getMe } from '../api/users';

export function useMe() {
  return useQuery({ queryKey: qk.me, queryFn: getMe });
}
