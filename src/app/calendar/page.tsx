"use client";

import { useState, useMemo, useEffect } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, addMonths, subMonths } from "date-fns";
import { zhCN } from "date-fns/locale";
import { ChevronLeft, ChevronRight, TrendingUp, Award, Target } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { getMonthlyStats, getStreakDays, DailyStats } from "@/lib/api/habits";

interface Stats {
  [date: string]: { completed: number; total: number };
}

export default function CalendarPage() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [stats, setStats] = useState<Stats>({});
  const [streakDays, setStreakDays] = useState(0);
  const [loading, setLoading] = useState(true);

  // 加载月度数据
  useEffect(() => {
    async function loadMonthData() {
      if (!user?.id) return;

      setLoading(true);
      try {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth() + 1;

        const [monthlyStats, streak] = await Promise.all([
          getMonthlyStats(user.id, year, month),
          getStreakDays(user.id),
        ]);

        // 转换为 Record 格式
        const statsRecord: Stats = {};
        monthlyStats.forEach((s) => {
          statsRecord[s.date] = {
            completed: s.completed,
            total: s.total,
          };
        });

        setStats(statsRecord);
        setStreakDays(streak);
      } catch (error) {
        console.error("加载月度数据失败:", error);
      } finally {
        setLoading(false);
      }
    }

    if (isAuthenticated) {
      loadMonthData();
    }
  }, [user?.id, currentMonth, isAuthenticated]);

  // 认证保护
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // 加载中
  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary-400 to-warm-400 animate-pulse" />
          <p className="text-gray-500">加载中...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // 计算月份统计
  const monthStats = useMemo(() => {
    let totalCompleted = 0;
    let totalPossible = 0;
    let activeDays = 0;

    days.forEach((day) => {
      const dateStr = format(day, "yyyy-MM-dd");
      const dayStats = stats[dateStr];
      if (dayStats) {
        totalCompleted += dayStats.completed;
        totalPossible += dayStats.total;
        if (dayStats.completed > 0) activeDays++;
      }
    });

    return {
      totalCompleted,
      totalPossible,
      rate: totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0,
      activeDays,
    };
  }, [currentMonth, stats, days]);

  const getDayColor = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    const dayStats = stats[dateStr];

    if (!dayStats || !isSameMonth(date, currentMonth)) {
      return "bg-gray-50";
    }

    const rate = dayStats.total > 0 ? dayStats.completed / dayStats.total : 0;

    if (rate === 0) return "bg-red-50";
    if (rate < 0.5) return "bg-orange-100";
    if (rate < 0.8) return "bg-yellow-100";
    return "bg-green-100";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-orange-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-lg border-b border-gray-100">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </Link>
          <h1 className="text-lg font-semibold text-gray-800">日历</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 pb-24">
        {/* 月份统计卡片 */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-soft">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-primary-500" />
              <span className="text-xs text-gray-500">完成率</span>
            </div>
            <p className="text-2xl font-bold text-gray-800">{monthStats.rate}%</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-soft">
            <div className="flex items-center gap-2 mb-2">
              <Award className="w-4 h-4 text-yellow-500" />
              <span className="text-xs text-gray-500">活跃天数</span>
            </div>
            <p className="text-2xl font-bold text-gray-800">{monthStats.activeDays}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-soft">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-green-500" />
              <span className="text-xs text-gray-500">完成次数</span>
            </div>
            <p className="text-2xl font-bold text-gray-800">{monthStats.totalCompleted}</p>
          </div>
        </div>

        {/* 日历 */}
        <div className="bg-white rounded-2xl p-4 shadow-soft">
          {/* 月份导航 */}
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>
            <h2 className="text-lg font-semibold text-gray-800">
              {format(currentMonth, "yyyy年M月", { locale: zhCN })}
            </h2>
            <button
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-gray-600" />
            </button>
          </div>

          {/* 星期标题 */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {["日", "一", "二", "三", "四", "五", "六"].map((day) => (
              <div key={day} className="text-center text-xs text-gray-400 py-2">
                {day}
              </div>
            ))}
          </div>

          {/* 日期格子 */}
          <div className="grid grid-cols-7 gap-1">
            {/* 前置空白 */}
            {Array.from({ length: monthStart.getDay() }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square" />
            ))}

            {/* 日期 */}
            {days.map((day) => {
              const dateStr = format(day, "yyyy-MM-dd");
              const dayStats = stats[dateStr];
              const isCurrentDay = isToday(day);

              return (
                <motion.button
                  key={dateStr}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`
                    aspect-square rounded-lg flex flex-col items-center justify-center
                    ${getDayColor(day)}
                    ${isCurrentDay ? "ring-2 ring-primary-400" : ""}
                    transition-colors
                  `}
                >
                  <span className={`text-sm ${isCurrentDay ? "font-bold text-primary-600" : "text-gray-700"}`}>
                    {format(day, "d")}
                  </span>
                  {dayStats && dayStats.completed > 0 && (
                    <span className="text-[10px] text-gray-400">
                      {dayStats.completed}/{dayStats.total}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* 图例 */}
          <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-red-50" />
              <span className="text-xs text-gray-500">未完成</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-yellow-100" />
              <span className="text-xs text-gray-500">部分完成</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-green-100" />
              <span className="text-xs text-gray-500">全部完成</span>
            </div>
          </div>
        </div>

        {/* 连续打卡 */}
        <div className="mt-6 bg-gradient-to-r from-primary-100 to-warm-100 rounded-2xl p-5">
          <h3 className="font-semibold text-gray-800 mb-3">🔥 连续打卡</h3>
          <div className="flex items-baseline gap-1">
            <span className="text-4xl font-bold text-primary-600">{streakDays}</span>
            <span className="text-gray-500">天</span>
          </div>
          <p className="text-sm text-gray-500 mt-2">
            {streakDays > 0
              ? `继续保持！你已经在摇摇晃晃中坚持了${streakDays}天 🌱`
              : "今天开始打卡，开启你的连续打卡之旅吧！"}
          </p>
        </div>
      </main>
    </div>
  );
}
