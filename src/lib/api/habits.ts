import { supabase } from "@/lib/supabase";
import { Habit, CheckIn, AIReview } from "@/types";

// ==================== 习惯相关 API ====================

export async function getHabits(userId: string): Promise<Habit[]> {
  const { data, error } = await supabase
    .from("habits")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createHabit(
  habit: Omit<Habit, "id" | "created_at">
): Promise<Habit> {
  const { data, error } = await supabase
    .from("habits")
    .insert(habit)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateHabit(
  id: string,
  updates: Partial<Habit>
): Promise<Habit> {
  const { data, error } = await supabase
    .from("habits")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteHabit(id: string): Promise<void> {
  const { error } = await supabase.from("habits").delete().eq("id", id);
  if (error) throw error;
}

// ==================== 打卡相关 API ====================

export async function getTodayCheckIns(userId: string): Promise<CheckIn[]> {
  const today = new Date().toISOString().split("T")[0];

  const { data, error } = await supabase
    .from("check_ins")
    .select("*")
    .eq("user_id", userId)
    .eq("check_date", today);

  if (error) throw error;
  return data || [];
}

export async function getCheckInsByDateRange(
  userId: string,
  startDate: string,
  endDate: string
): Promise<CheckIn[]> {
  const { data, error } = await supabase
    .from("check_ins")
    .select("*")
    .eq("user_id", userId)
    .gte("check_date", startDate)
    .lte("check_date", endDate)
    .order("check_date", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function toggleCheckIn(
  habitId: string,
  userId: string,
  completed: boolean = true,
  note?: string,
  mood?: number
): Promise<CheckIn> {
  const today = new Date().toISOString().split("T")[0];

  // 先检查是否已有打卡记录
  const { data: existing } = await supabase
    .from("check_ins")
    .select("*")
    .eq("habit_id", habitId)
    .eq("check_date", today)
    .single();

  if (existing) {
    // 更新现有记录
    const { data, error } = await supabase
      .from("check_ins")
      .update({ completed, note, mood })
      .eq("id", existing.id)
      .select()
      .single();

    if (error) throw error;
    return data;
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
    return data;
  }
}

export async function getStreakDays(userId: string): Promise<number> {
  const { data, error } = await supabase.rpc("get_streak_days", {
    user_id: userId,
  });

  if (error) {
    // 如果 RPC 不存在，使用备用计算方法
    return calculateStreakLocally(userId);
  }

  return data || 0;
}

async function calculateStreakLocally(userId: string): Promise<number> {
  const checkIns = await getCheckInsByDateRange(
    userId,
    new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    new Date().toISOString().split("T")[0]
  );

  if (checkIns.length === 0) return 0;

  // 按日期分组
  const datesWithCheckIns = new Set(
    checkIns.filter((c) => c.completed).map((c) => c.check_date)
  );

  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);

  while (datesWithCheckIns.has(currentDate.toISOString().split("T")[0])) {
    streak++;
    currentDate.setDate(currentDate.getDate() - 1);
  }

  return streak;
}

// ==================== AI 复盘相关 API ====================

export async function getTodayReview(userId: string): Promise<AIReview | null> {
  const today = new Date().toISOString().split("T")[0];

  const { data, error } = await supabase
    .from("ai_reviews")
    .select("*")
    .eq("user_id", userId)
    .eq("review_date", today)
    .single();

  if (error && error.code !== "PGRST116") throw error; // PGRST116 = 没有找到记录
  return data;
}

export async function getReviewsByDateRange(
  userId: string,
  startDate: string,
  endDate: string
): Promise<AIReview[]> {
  const { data, error } = await supabase
    .from("ai_reviews")
    .select("*")
    .eq("user_id", userId)
    .gte("review_date", startDate)
    .lte("review_date", endDate)
    .order("review_date", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function saveReview(review: Omit<AIReview, "id" | "created_at">): Promise<AIReview> {
  const { data, error } = await supabase
    .from("ai_reviews")
    .upsert(review, { onConflict: "user_id,review_date" })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ==================== 统计相关 API ====================

export interface DailyStats {
  date: string;
  completed: number;
  total: number;
  rate: number;
}

export async function getMonthlyStats(
  userId: string,
  year: number,
  month: number
): Promise<DailyStats[]> {
  const startDate = new Date(year, month - 1, 1).toISOString().split("T")[0];
  const endDate = new Date(year, month, 0).toISOString().split("T")[0];

  const [habits, checkIns] = await Promise.all([
    getHabits(userId),
    getCheckInsByDateRange(userId, startDate, endDate),
  ]);

  const stats: DailyStats[] = [];
  const current = new Date(startDate);
  const end = new Date(endDate);

  while (current <= end) {
    const dateStr = current.toISOString().split("T")[0];
    const dayCheckIns = checkIns.filter((c) => c.check_date === dateStr);
    const completed = dayCheckIns.filter((c) => c.completed).length;

    stats.push({
      date: dateStr,
      completed,
      total: habits.length,
      rate: habits.length > 0 ? Math.round((completed / habits.length) * 100) : 0,
    });

    current.setDate(current.getDate() + 1);
  }

  return stats;
}
