import { create } from "zustand";
import type { TxType } from "@/lib/life/types";

export type Composer =
  | null
  | { kind: "task"; id?: string; dueDate?: string; goalId?: string; projectId?: string }
  | { kind: "habit"; id?: string }
  | { kind: "habits" }
  | { kind: "tx"; type: TxType; id?: string };

interface UiState {
  toast: string | null;
  toastTimer: number | null;
  showToast: (message: string) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  quickOpen: boolean;
  setQuickOpen: (open: boolean) => void;
  composer: Composer;
  openTask: (id?: string, defaults?: { dueDate?: string; goalId?: string; projectId?: string }) => void;
  openHabit: (id?: string) => void;
  openHabitCheck: () => void;
  openTx: (type?: TxType, id?: string) => void;
  closeComposer: () => void;
}

export const useUi = create<UiState>((set, get) => ({
  toast: null,
  toastTimer: null,
  showToast(message) {
    const prev = get().toastTimer;
    if (prev) window.clearTimeout(prev);
    const toastTimer = window.setTimeout(() => set({ toast: null, toastTimer: null }), 2200);
    set({ toast: message, toastTimer });
  },
  searchOpen: false,
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  quickOpen: false,
  setQuickOpen: (quickOpen) => set({ quickOpen }),
  composer: null,
  openTask: (id, defaults) => set({ composer: { kind: "task", id, ...defaults }, quickOpen: false }),
  openHabit: (id) => set({ composer: { kind: "habit", id }, quickOpen: false }),
  openHabitCheck: () => set({ composer: { kind: "habits" }, quickOpen: false }),
  openTx: (type = "expense", id) => set({ composer: { kind: "tx", type, id }, quickOpen: false }),
  closeComposer: () => set({ composer: null }),
}));
