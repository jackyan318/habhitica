import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Habit, CheckIn, AIReview } from "@/types";

interface AppState {
  // 用户状态
  user: {
    id: string;
    email: string;
    name: string;
    isPremium: boolean;
  } | null;

  // 习惯列表
  habits: Habit[];

  // 今日打卡记录
  todayCheckIns: CheckIn[];

  // AI 复盘
  currentReview: AIReview | null;

  // Actions
  setUser: (user: AppState["user"]) => void;
  setHabits: (habits: Habit[]) => void;
  addHabit: (habit: Habit) => void;
  updateHabit: (id: string, habit: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  setTodayCheckIns: (checkIns: CheckIn[]) => void;
  addCheckIn: (checkIn: CheckIn) => void;
  setCurrentReview: (review: AIReview | null) => void;
  reset: () => void;
}

const initialState = {
  user: null,
  habits: [],
  todayCheckIns: [],
  currentReview: null,
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...initialState,

      setUser: (user) => set({ user }),

      setHabits: (habits) => set({ habits }),

      addHabit: (habit) =>
        set((state) => ({
          habits: [...state.habits, habit],
        })),

      updateHabit: (id, updates) =>
        set((state) => ({
          habits: state.habits.map((h) =>
            h.id === id ? { ...h, ...updates } : h
          ),
        })),

      deleteHabit: (id) =>
        set((state) => ({
          habits: state.habits.filter((h) => h.id !== id),
        })),

      setTodayCheckIns: (checkIns) => set({ todayCheckIns: checkIns }),

      addCheckIn: (checkIn) =>
        set((state) => ({
          todayCheckIns: [...state.todayCheckIns, checkIn],
        })),

      setCurrentReview: (review) => set({ currentReview: review }),

      reset: () => set(initialState),
    }),
    {
      name: "habitflow-storage",
      partialize: (state) => ({
        user: state.user,
      }),
    }
  )
);
