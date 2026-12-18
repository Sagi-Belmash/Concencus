import type { Side } from '@consensus/shared';
import { create } from 'zustand';

export type MindChangeToastData = { id: number; debateId: string; side: Side; message: string };

type State = {
  toast: MindChangeToastData | null;
  show: (debateId: string, side: Side, message: string) => void;
  hide: (id: number) => void;
};

export const TOAST_VISIBLE_MS = 4000;
let nextId = 1;

/** The store owns expiry so a toast can't outlive its moment if no screen shows it. */
export const useMindChangeToast = create<State>((set, get) => ({
  toast: null,
  show: (debateId, side, message) => {
    const id = nextId++;
    set({ toast: { id, debateId, side, message } });
    setTimeout(() => get().hide(id), TOAST_VISIBLE_MS);
  },
  hide: (id) => set((s) => (s.toast?.id === id ? { toast: null } : s)),
}));
