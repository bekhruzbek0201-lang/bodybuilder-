import type { GoalLevel } from "@/lib/life/types";
import { create } from "zustand";

interface GoalsState {
  expanded: Record<string, boolean>;
  editorOpen: boolean;
  editingId: string | null;
  parentForNew: string | null;
  levelForNew: GoalLevel | null;
  toggle: (id: string) => void;
  expandAll: (ids: string[]) => void;
  openEditor: (id: string | null, parentId?: string | null, level?: GoalLevel | null) => void;
  closeEditor: () => void;
}

export const useGoals = create<GoalsState>((set) => ({
  expanded: {},
  editorOpen: false,
  editingId: null,
  parentForNew: null,
  levelForNew: null,
  toggle: (id) =>
    set((state) => ({ expanded: { ...state.expanded, [id]: !state.expanded[id] } })),
  expandAll: (ids) => set({ expanded: Object.fromEntries(ids.map((id) => [id, true])) }),
  openEditor: (id, parentId = null, level = null) =>
    set({ editorOpen: true, editingId: id, parentForNew: parentId, levelForNew: level }),
  closeEditor: () => set({ editorOpen: false, editingId: null, parentForNew: null, levelForNew: null }),
}));
