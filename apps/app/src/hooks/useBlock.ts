import type { BlockedUser, Me, PublicProfile } from '@consensus/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '../api/queryKeys';
import { setBlocked } from '../api/trust';

type Vars = { user: BlockedUser; blocked: boolean };

export function useBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ user, blocked }: Vars) => setBlocked(user, blocked),
    onMutate: async ({ user, blocked }) => {
      const profileKey = qk.profile(user.username);
      await Promise.all([qc.cancelQueries({ queryKey: qk.me }), qc.cancelQueries({ queryKey: profileKey })]);
      const prevMe = qc.getQueryData<Me>(qk.me);
      const prevProfile = qc.getQueryData<PublicProfile>(profileKey);
      if (prevMe) {
        const others = prevMe.blockedUsers.filter((b) => b.id !== user.id);
        qc.setQueryData<Me>(qk.me, { ...prevMe, blockedUsers: blocked ? [...others, user] : others });
      }
      if (prevProfile) qc.setQueryData<PublicProfile>(profileKey, { ...prevProfile, blockedByMe: blocked });
      return { prevMe, prevProfile, profileKey };
    },
    onError: (_e, _vars, ctx) => {
      if (!ctx) return;
      if (ctx.prevMe) qc.setQueryData(qk.me, ctx.prevMe);
      if (ctx.prevProfile) qc.setQueryData(ctx.profileKey, ctx.prevProfile);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.me });
      void qc.invalidateQueries({ queryKey: qk.feedAll });
      void qc.invalidateQueries({ queryKey: ['arguments'] });
      void qc.invalidateQueries({ queryKey: ['replies'] });
    },
  });
}
