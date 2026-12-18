import type { CreateDebateBody } from '@consensus/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createDebate } from '../api/debates';
import { qk } from '../api/queryKeys';

export function useCreateDebate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateDebateBody) => createDebate(body),
    onSuccess: (debate) => {
      qc.setQueryData(qk.debate(debate.id), debate);
      void qc.invalidateQueries({ queryKey: qk.feedAll });
      void qc.invalidateQueries({ queryKey: qk.me });
    },
  });
}
