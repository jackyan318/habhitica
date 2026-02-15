"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  User,
  Crown,
  Settings,
  Bell,
  Moon,
  HelpCircle,
  LogOut,
  ChevronRight,
  Sparkles,
  Star,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { getHabits, getCheckInsByDateRange } from "@/lib/api/habits";
import { format } from "date-fns";

export default function ProfilePage() {
  const router = useRouter();
  const { user, signOut, loading: authLoading, isAuthenticated } = useAuth();
  const [isPremium, setIsPremium] = useState(false);
  const [stats, setStats] = useState({
    totalCheckIns: 0,
    habitCount: 0,
    streakDays: 0,
  });
  const [loading, setLoading] = useState(true);

  // 加载统计数据
  useEffect(() => {
    async function loadStats() {
      if (!user?.id) return;

      try {
        const today = new Date();
        const startDate = format(new Date(today.getFullYear(), today.getMonth(), 1), "yyyy-MM-dd");
        const endDate = format(today, "yyyy-MM-dd");

        const [habits, checkIns] = await Promise.all([
          getHabits(user.id),
          getCheckInsByDateRange(user.id, startDate, endDate),
        ]);

        // 计算连续打卡天数
        const datesWithCheckIns = new Set(
          checkIns.filter((c) => c.completed).map((c) => c.check_date)
        );
        let streak = 0;
        let currentDate = new Date();
        currentDate.setHours(0, 0, 0, 0);

        while (datesWithCheckIns.has(format(currentDate, "yyyy-MM-dd"))) {
          streak++;
          currentDate.setDate(currentDate.getDate() - 1);
        }

        setStats({
          totalCheckIns: checkIns.filter((c) => c.completed).length,
          habitCount: habits.length,
          streakDays: streak,
        });

        setIsPremium(user.is_premium || false);
      } catch (error) {
        console.error("加载统计数据失败:", error);
      } finally {
        setLoading(false);
      }
    }

    if (isAuthenticated) {
      loadStats();
    }
  }, [user?.id, isAuthenticated]);

  // 认证保护
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // 处理登出
  const handleSignOut = async () => {
    const result = await signOut();
    if (result.error) {
      console.error("登出失败:", result.error);
    } else {
      router.push("/login");
    }
  };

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

  const menuItems = [
    { icon: Bell, label: "提醒设置", desc: "管理打卡提醒" },
    { icon: Moon, label: "深色模式", desc: "跟随系统" },
    { icon: HelpCircle, label: "帮助中心", desc: "常见问题解答" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-soft-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-lg border-b border-gray-100">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </Link>
          <h1 className="text-lg font-semibold text-gray-800">我的</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 pb-24">
        {/* 用户信息卡片 */}
        <div className="bg-white rounded-2xl p-5 shadow-soft mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-400 to-warm-400 flex items-center justify-center text-white text-2xl">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt="avatar" className="w-full h-full rounded-full object-cover" />
              ) : (
                "😊"
              )}
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-semibold text-gray-800">{user?.name || "朋友"}</h2>
              <p className="text-sm text-gray-500">{user?.email}</p>
            </div>
            <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
              <Settings className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* 统计 */}
          <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-gray-100">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary-500">{stats.totalCheckIns}</p>
              <p className="text-xs text-gray-500">总打卡</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-500">{stats.habitCount}</p>
              <p className="text-xs text-gray-500">习惯数</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-yellow-500">{stats.streakDays}</p>
              <p className="text-xs text-gray-500">连续天</p>
            </div>
          </div>
        </div>

        {/* 会员升级卡片 */}
        {!isPremium && (
          <Link href="/subscribe">
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="bg-gradient-to-r from-soft-500 to-primary-500 rounded-2xl p-5 mb-6 text-white cursor-pointer"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold">升级 Premium</h3>
                  <p className="text-sm text-white/80">解锁 AI 深度洞察</p>
                </div>
              </div>
              <ul className="text-sm space-y-2 mb-4">
                <li className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> 每日深度 AI 复盘
                </li>
                <li className="flex items-center gap-2">
                  <Star className="w-4 h-4" /> 个性化成长建议
                </li>
                <li className="flex items-center gap-2">
                  <Star className="w-4 h-4" /> 情绪趋势分析
                </li>
              </ul>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">$4.99</span>
                <span className="text-white/80">/月</span>
              </div>
            </motion.div>
          </Link>
        )}

        {/* Premium 已激活 */}
        {isPremium && (
          <div className="bg-gradient-to-r from-yellow-400 to-orange-400 rounded-2xl p-5 mb-6 text-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold">Premium 已激活</h3>
                <p className="text-sm text-white/80">享受所有高级功能</p>
              </div>
            </div>
          </div>
        )}

        {/* 设置菜单 */}
        <div className="bg-white rounded-2xl shadow-soft overflow-hidden">
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                className={`w-full flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors ${
                  index !== menuItems.length - 1 ? "border-b border-gray-100" : ""
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-gray-600" />
                </div>
                <div className="flex-1 text-left">
                  <p className="font-medium text-gray-800">{item.label}</p>
                  <p className="text-sm text-gray-500">{item.desc}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
            );
          })}
        </div>

        {/* 退出登录 */}
        <button
          onClick={handleSignOut}
          className="w-full mt-6 flex items-center justify-center gap-2 p-4 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>退出登录</span>
        </button>

        {/* 版本信息 */}
        <p className="text-center text-xs text-gray-400 mt-8">
          HabitFlow v1.0.0
        </p>
      </main>
    </div>
  );
}
