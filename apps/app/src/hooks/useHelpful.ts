import { useMutation, useQueryClient } from '@tanstack/react-query';
import { setHelpful } from '../api/arguments';
import { patchPost, restoreSnapshot, snapshotPosts } from '../features/debate/postCache';

type Vars = { argumentId: string; on: boolean };

export function useHelpful(debateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ argumentId, on }: Vars) => setHelpful(argumentId, on),
    onMutate: async ({ argumentId, on }) => {
      const snapshot = await snapshotPosts(qc, debateId);
      patchPost(qc, debateId, argumentId, (a) =>
        a.viewer.markedHelpful === on
          ? a
          : {
              ...a,
              helpfulCount: Math.max(0, a.helpfulCount + (on ? 1 : -1)),
              viewer: { ...a.viewer, markedHelpful: on },
            },
      );
      return { snapshot };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.snapshot) restoreSnapshot(qc, ctx.snapshot);
    },
    onSuccess: (res) => {
      patchPost(qc, debateId, res.argumentId, (a) => ({
        ...a,
        helpfulCount: res.helpfulCount,
        viewer: { ...a.viewer, markedHelpful: res.markedHelpful },
      }));
    },
  });
}
