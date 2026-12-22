import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createArgument, createReply } from '../api/arguments';
import { qk } from '../api/queryKeys';

type Vars = { body: string; imageKey?: string };

/** Top-level argument when parentId is omitted, otherwise a reply to parentId. */
export function useCreatePost(debateId: string, parentId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ body, imageKey }: Vars) =>
      parentId ? createReply(parentId, { body, imageKey }) : createArgument(debateId, { body, imageKey }),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.argumentsAll(debateId) });
      void qc.invalidateQueries({ queryKey: qk.debate(debateId) });
      void qc.invalidateQueries({ queryKey: qk.repliesAll });
      // The feed says how many arguments a debate has, so it hears about the new one too.
      void qc.invalidateQueries({ queryKey: qk.feedAll });
    },
  });
}
