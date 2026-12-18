import type { Me, PatchMeBody } from '@consensus/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '../api/queryKeys';
import { patchMe } from '../api/users';

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PatchMeBody) => patchMe(body),
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: qk.me });
      const prev = qc.getQueryData<Me>(qk.me);
      if (prev) {
        const { avatarKey: _avatarKey, ...rest } = body;
        qc.setQueryData<Me>(qk.me, { ...prev, ...rest });
      }
      return { prev };
    },
    onError: (_e, _body, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.me, ctx.prev);
    },
    onSuccess: (me) => {
      qc.setQueryData(qk.me, me);
      void qc.invalidateQueries({ queryKey: qk.profile(me.username) });
    },
  });
}
