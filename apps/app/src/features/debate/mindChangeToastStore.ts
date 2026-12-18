import type { Side } from '@consensus/shared';
import { create } from 'zustand';

export type MindChangeToastData = { id: number; side: Side; message: string };

type State = {
  toast: MindChangeToastData | null;
  show: (side: Side, message: string) => void;
  hide: (id: number) => void;
};

let nextId = 1;

export const useMindChangeToast = create<State>((set) => ({
  toast: null,
  show: (side, message) => set({ toast: { id: nextId++, side, message } }),
  hide: (id) => set((s) => (s.toast?.id === id ? { toast: null } : s)),
}));
