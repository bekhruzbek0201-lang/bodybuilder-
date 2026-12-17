import { create } from "zustand";

interface GoalsState {
  expanded: Record<string, boolean>;
  editorOpen: boolean;
  editingId: string | null;
  parentForNew: string | null;
  toggle: (id: string) => void;
  expandAll: (ids: string[]) => void;
  openEditor: (id: string | null, parentId?: string | null) => void;
  closeEditor: () => void;
}

export const useGoals = create<GoalsState>((set) => ({
  expanded: {},
  editorOpen: false,
  editingId: null,
  parentForNew: null,
  toggle: (id) =>
    set((state) => ({ expanded: { ...state.expanded, [id]: !state.expanded[id] } })),
  expandAll: (ids) => set({ expanded: Object.fromEntries(ids.map((id) => [id, true])) }),
  openEditor: (id, parentId = null) =>
    set({ editorOpen: true, editingId: id, parentForNew: parentId }),
  closeEditor: () => set({ editorOpen: false, editingId: null, parentForNew: null }),
}));
