"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { Habit, CheckIn } from "@/types";

interface UseHabitsState {
  habits: Habit[];
  todayCheckIns: CheckIn[];
  loading: boolean;
  error: string | null;
}

export function useHabits(userId: string | null) {
  const [state, setState] = useState<UseHabitsState>({
    habits: [],
    todayCheckIns: [],
    loading: true,
    error: null,
  });

  // 获取习惯列表
  const fetchHabits = useCallback(async () => {
    if (!userId) return;

    try {
      const { data, error } = await supabase
        .from("habits")
        .select("*")
        .eq("user_id", userId)
        .eq("is_active", true)
        .order("created_at", { ascending: true });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("获取习惯失败:", error);
      return [];
    }
  }, [userId]);

  // 获取今日打卡记录
  const fetchTodayCheckIns = useCallback(async () => {
    if (!userId) return;

    const today = new Date().toISOString().split("T")[0];

    try {
      const { data, error } = await supabase
        .from("check_ins")
        .select("*")
        .eq("user_id", userId)
        .eq("check_date", today);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("获取打卡记录失败:", error);
      return [];
    }
  }, [userId]);

  // 初始化加载数据
  const loadData = useCallback(async () => {
    if (!userId) {
      setState((prev) => ({ ...prev, loading: false }));
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const [habits, checkIns] = await Promise.all([
        fetchHabits(),
        fetchTodayCheckIns(),
      ]);

      setState({
        habits: habits || [],
        todayCheckIns: checkIns || [],
        loading: false,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: "加载数据失败",
      }));
    }
  }, [userId, fetchHabits, fetchTodayCheckIns]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 创建习惯
  const createHabit = useCallback(
    async (habit: Omit<Habit, "id" | "user_id" | "created_at" | "is_active">) => {
      if (!userId) return { success: false, error: "未登录" };

      try {
        const { data, error } = await supabase
          .from("habits")
          .insert({
            user_id: userId,
            name: habit.name,
            icon: habit.icon || "⭐",
            color: habit.color || "#f19432",
            frequency: habit.frequency || "daily",
            reminder_time: habit.reminder_time,
            is_active: true,
          })
          .select()
          .single();

        if (error) throw error;

        setState((prev) => ({
          ...prev,
          habits: [...prev.habits, data],
        }));

        return { success: true, data };
      } catch (error) {
        console.error("创建习惯失败:", error);
        return { success: false, error: "创建失败" };
      }
    },
    [userId]
  );

  // 更新习惯
  const updateHabit = useCallback(
    async (habitId: string, updates: Partial<Habit>) => {
      try {
        const { data, error } = await supabase
          .from("habits")
          .update(updates)
          .eq("id", habitId)
          .select()
          .single();

        if (error) throw error;

        setState((prev) => ({
          ...prev,
          habits: prev.habits.map((h) => (h.id === habitId ? data : h)),
        }));

        return { success: true, data };
      } catch (error) {
        console.error("更新习惯失败:", error);
        return { success: false, error: "更新失败" };
      }
    },
    []
  );

  // 删除习惯（软删除）
  const deleteHabit = useCallback(async (habitId: string) => {
    try {
      const { error } = await supabase
        .from("habits")
        .update({ is_active: false })
        .eq("id", habitId);

      if (error) throw error;

      setState((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
      }));

      return { success: true };
    } catch (error) {
      console.error("删除习惯失败:", error);
      return { success: false, error: "删除失败" };
    }
  }, []);

  // 打卡/取消打卡
  const toggleCheckIn = useCallback(
    async (habitId: string, completed: boolean, note?: string, mood?: number) => {
      if (!userId) return { success: false, error: "未登录" };

      const today = new Date().toISOString().split("T")[0];

      try {
        // 检查是否已有打卡记录
        const { data: existing } = await supabase
          .from("check_ins")
          .select("*")
          .eq("habit_id", habitId)
          .eq("check_date", today)
          .single();

        let checkIn: CheckIn;

        if (existing) {
          // 更新现有记录
          const { data, error } = await supabase
            .from("check_ins")
            .update({ completed, note, mood })
            .eq("id", existing.id)
            .select()
            .single();

          if (error) throw error;
          checkIn = data;
        } else {
          // 创建新记录
          const { data, error } = await supabase
            .from("check_ins")
            .insert({
              habit_id: habitId,
              user_id: userId,
              check_date: today,
              completed,
              note,
              mood,
            })
            .select()
            .single();

          if (error) throw error;
          checkIn = data;
        }

        // 更新本地状态
        setState((prev) => {
          const existingIndex = prev.todayCheckIns.findIndex(
            (c) => c.habit_id === habitId
          );

          if (existingIndex >= 0) {
            const newCheckIns = [...prev.todayCheckIns];
            newCheckIns[existingIndex] = checkIn;
            return { ...prev, todayCheckIns: newCheckIns };
          } else {
            return { ...prev, todayCheckIns: [...prev.todayCheckIns, checkIn] };
          }
        });

        return { success: true, data: checkIn };
      } catch (error) {
        console.error("打卡失败:", error);
        return { success: false, error: "打卡失败" };
      }
    },
    [userId]
  );

  // 检查某个习惯今日是否已打卡
  const isHabitCompleted = useCallback(
    (habitId: string) => {
      const checkIn = state.todayCheckIns.find(
        (c) => c.habit_id === habitId && c.completed
      );
      return !!checkIn;
    },
    [state.todayCheckIns]
  );

  // 计算完成统计
  const stats = {
    total: state.habits.length,
    completed: state.todayCheckIns.filter((c) => c.completed).length,
    get percent() {
      return this.total > 0
        ? Math.round((this.completed / this.total) * 100)
        : 0;
    },
  };

  return {
    ...state,
    stats,
    createHabit,
    updateHabit,
    deleteHabit,
    toggleCheckIn,
    isHabitCompleted,
    refresh: loadData,
  };
}
