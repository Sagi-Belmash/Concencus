import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { getTags } from '../api/tags';
import { qk } from '../api/queryKeys';

const DEBOUNCE_MS = 250;

/** Autocomplete for a normalised tag prefix; '' gives popular tags. */
export function useTags(q: string, enabled = true) {
  const [debounced, setDebounced] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q]);
  return useQuery({
    queryKey: qk.tags(debounced),
    queryFn: () => getTags(debounced),
    enabled,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
    select: (r) => r.items,
  });
}
