import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { getSimilar } from '../api/debates';
import { qk } from '../api/queryKeys';

const DEBOUNCE_MS = 400;

export function useSimilar(title: string) {
  const [debounced, setDebounced] = useState(title.trim());
  useEffect(() => {
    const t = setTimeout(() => setDebounced(title.trim()), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [title]);
  return useQuery({
    queryKey: qk.similar(debounced),
    queryFn: () => getSimilar(debounced),
    enabled: debounced.length >= 3,
    staleTime: 60_000,
    select: (r) => r.items,
  });
}
