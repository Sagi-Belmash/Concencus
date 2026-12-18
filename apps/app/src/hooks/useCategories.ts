import { useQuery } from '@tanstack/react-query';
import { getCategories } from '../api/debates';
import { qk } from '../api/queryKeys';

export function useCategories() {
  return useQuery({
    queryKey: qk.categories,
    queryFn: getCategories,
    staleTime: Infinity,
    select: (r) => r.items,
  });
}
