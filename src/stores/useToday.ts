import { create } from "zustand";

interface TodayState {
  dayEndOpen: boolean;
  openDayEnd: () => void;
  closeDayEnd: () => void;
}

export const useToday = create<TodayState>((set) => ({
  dayEndOpen: false,
  openDayEnd: () => set({ dayEndOpen: true }),
  closeDayEnd: () => set({ dayEndOpen: false }),
}));
