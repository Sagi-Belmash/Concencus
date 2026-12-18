import type { Argument, DebateDetail } from '@consensus/shared';
import { MIND_CHANGE_COOLDOWN_MS } from '@consensus/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '../api/queryKeys';
import { postMindChange } from '../api/votes';
import { patchPost, restoreSnapshot, snapshotPosts } from '../features/debate/postCache';

export type MindChangeVars = { post: Argument; note?: string; idempotencyKey: string };

export function useMindChange(debateId: string) {
  const qc = useQueryClient();
  const key = qk.debate(debateId);
  return useMutation({
    mutationKey: qk.mindChangeMutation(debateId),
    mutationFn: ({ post, note, idempotencyKey }: MindChangeVars) =>
      postMindChange(debateId, { creditedArgumentId: post.id, note: note?.trim() || undefined }, idempotencyKey),
    onMutate: async ({ post }) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<DebateDetail>(key);
      const posts = await snapshotPosts(qc, debateId);
      const to = post.authorSide;
      if (prev) {
        qc.setQueryData<DebateDetail>(key, {
          ...prev,
          myStance: to,
          mindsChanged: prev.mindsChanged + 1,
          nextMindChangeAt: new Date(Date.now() + MIND_CHANGE_COOLDOWN_MS).toISOString(),
          counts: {
            ...prev.counts,
            votesA: prev.counts.votesA + (to === 'A' ? 1 : -1),
            votesB: prev.counts.votesB + (to === 'B' ? 1 : -1),
            changesToA: prev.counts.changesToA + (to === 'A' ? 1 : 0),
            changesToB: prev.counts.changesToB + (to === 'B' ? 1 : 0),
          },
        });
      }
      patchPost(qc, debateId, post.id, (a) => ({
        ...a,
        persuadedCount: a.persuadedCount + 1,
        viewer: { ...a.viewer, credited: true },
      }));
      return { prev, posts };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
      if (ctx?.posts) restoreSnapshot(qc, ctx.posts);
    },
    onSuccess: (res) => {
      qc.setQueryData<DebateDetail>(key, (d) =>
        d
          ? {
              ...d,
              myStance: res.myStance,
              counts: res.counts,
              mindsChanged: res.counts.changesToA + res.counts.changesToB,
              nextMindChangeAt: res.nextMindChangeAt,
            }
          : d,
      );
      patchPost(qc, debateId, res.creditedArgumentId, (a) => ({ ...a, persuadedCount: res.creditedPersuadedCount }));
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: key });
      void qc.invalidateQueries({ queryKey: qk.argumentsAll(debateId) });
      void qc.invalidateQueries({ queryKey: qk.feedAll });
      void qc.invalidateQueries({ queryKey: qk.me });
    },
  });
}
