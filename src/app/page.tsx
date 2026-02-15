"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import {
  Plus,
  User,
  Sparkles,
  Check,
  Sun,
  Moon,
  Clock,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import { Toast } from "@/components/ReviewCard";
import { Habit } from "@/types";
import { useAuth } from "@/lib/auth";
import { useHabits } from "@/lib/hooks/useHabits";

const GREETINGS = [
  { time: "morning", text: "早上好", icon: Sun, period: [5, 12] },
  { time: "afternoon", text: "下午好", icon: Sun, period: [12, 18] },
  { time: "evening", text: "晚上好", icon: Moon, period: [18, 24] },
];

function getGreeting() {
  const hour = new Date().getHours();
  const greeting = GREETINGS.find(
    (g) => hour >= g.period[0] && hour < g.period[1]
  ) || GREETINGS[0];
  return greeting;
}

export default function HomePage() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated, signOut } = useAuth();
  const {
    habits,
    todayCheckIns,
    loading: habitsLoading,
    createHabit,
    toggleCheckIn,
    isHabitCompleted,
    stats,
  } = useHabits(user?.id || null);

  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [showAddModal, setShowAddModal] = useState(false);
  const [encouragement, setEncouragement] = useState<string | null>(null);

  // 同步本地完成状态与服务器状态
  useEffect(() => {
    if (habits.length > 0) {
      const completed = new Set(
        habits.filter((h) => isHabitCompleted(h.id)).map((h) => h.id)
      );
      setCompletedIds(completed);
    }
  }, [habits, todayCheckIns, isHabitCompleted]);

  const greeting = getGreeting();
  const GreetingIcon = greeting.icon;
  const today = format(new Date(), "M月d日 EEEE", { locale: zhCN });
  const completedCount = stats.completed;
  const totalCount = stats.total;
  const progressPercent = stats.percent;

  const handleCheckIn = async (habitId: string) => {
    const habit = habits.find((h) => h.id === habitId);
    if (!habit) return;

    const isCurrentlyCompleted = completedIds.has(habitId);
    const newCompleted = !isCurrentlyCompleted;

    // 先更新本地状态
    if (newCompleted) {
      setCompletedIds((prev) => new Set(prev).add(habitId));
      // 生成鼓励语
      const messages = [
        `完成「${habit.name}」啦！每一步都算数 ✨`,
        `太棒了！「${habit.name}」打卡成功～`,
        `「${habit.name}」✓ 又向前迈了一小步！`,
        `完成！「${habit.name}」这个小胜利值得记住 🌟`,
      ];
      setEncouragement(messages[Math.floor(Math.random() * messages.length)]);
      setTimeout(() => setEncouragement(null), 3000);
    } else {
      setCompletedIds((prev) => {
        const next = new Set(prev);
        next.delete(habitId);
        return next;
      });
      setEncouragement(null);
    }

    // 调用 API
    await toggleCheckIn(habitId, newCompleted);
  };

  const addHabit = async (name: string, icon: string, color: string) => {
    const result = await createHabit({
      name,
      icon,
      color,
      frequency: "daily",
    });

    if (result.success) {
      setShowAddModal(false);
    }
  };

  // 加载中
  if (authLoading || habitsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary-400 to-warm-400 animate-pulse" />
          <p className="text-gray-500">加载中...</p>
        </div>
      </div>
    );
  }

  // 未登录状态 - 显示欢迎页面
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary-400 to-warm-400 flex items-center justify-center">
            <Sparkles className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">HabitFlow</h1>
          <p className="text-gray-500 mb-8">
            "摇摇晃晃，也要前进" 🌱
            <br />
            每一小步，都是成长
          </p>
          <div className="space-y-3">
            <Link
              href="/login"
              className="block w-full py-4 rounded-xl bg-gradient-to-r from-primary-500 to-warm-500 text-white font-medium text-center"
            >
              登录
            </Link>
            <Link
              href="/register"
              className="block w-full py-4 rounded-xl border-2 border-primary-200 text-primary-600 font-medium text-center hover:bg-primary-50 transition-colors"
            >
              注册账号
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      {/* 鼓励语 Toast */}
      <Toast message={encouragement || ""} visible={!!encouragement} />

      {/* Header */}
      <header className="p-6 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-warm-400 flex items-center justify-center text-white">
              <GreetingIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm text-gray-500">{today}</p>
              <h1 className="text-lg font-semibold text-gray-800">
                {greeting.text}，{user?.name || "朋友"}
              </h1>
            </div>
          </div>
          <Link
            href="/profile"
            className="w-10 h-10 rounded-full bg-white shadow-soft flex items-center justify-center hover:shadow-warm transition-shadow"
          >
            <User className="w-5 h-5 text-gray-500" />
          </Link>
        </div>
      </header>

      {/* 问候卡片 */}
      <section className="px-6 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/70 backdrop-blur-sm rounded-2xl p-5 shadow-warm border border-white/50"
        >
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-primary-500" />
            <span className="text-sm font-medium text-primary-600">今日进度</span>
          </div>
          <p className="text-gray-600 text-sm mb-4">
            {completedCount === 0
              ? "今天也要摇摇晃晃前进呀～每个小习惯都是对自己的温柔"
              : completedCount === totalCount
              ? "哇！今天完成了所有习惯！但你知道吗，即使只完成一半也很棒～"
              : `已经完成了${completedCount}个习惯，继续加油！不完美也是生活的一部分`}
          </p>
          {/* 进度条 */}
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-primary-400 to-warm-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
          <p className="text-right text-xs text-gray-400 mt-1">
            {completedCount}/{totalCount} · {progressPercent}%
          </p>
        </motion.div>
      </section>

      {/* 习惯列表 */}
      <section className="px-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">今日习惯</h2>
          <span className="text-sm text-gray-400">{completedCount}/{totalCount} 完成</span>
        </div>

        <div className="space-y-3">
          {habits.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary-100 flex items-center justify-center">
                <Plus className="w-8 h-8 text-primary-500" />
              </div>
              <p className="text-gray-500 mb-2">还没有添加习惯</p>
              <p className="text-sm text-gray-400">
                点击下方按钮添加你的第一个习惯吧
              </p>
            </div>
          ) : (
            habits.map((habit, index) => (
              <motion.div
                key={habit.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <HabitCard
                  habit={habit}
                  isCompleted={completedIds.has(habit.id)}
                  onCheckIn={() => handleCheckIn(habit.id)}
                />
              </motion.div>
            ))
          )}
        </div>

        {/* 添加习惯按钮 */}
        <button
          onClick={() => setShowAddModal(true)}
          className="w-full mt-4 p-4 border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center gap-2 text-gray-400 hover:border-primary-300 hover:text-primary-500 transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>添加新习惯</span>
        </button>
      </section>

      {/* AI 复盘卡片 */}
      <section className="px-6">
        <Link href="/review">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-br from-soft-100 to-soft-50 rounded-2xl p-5 shadow-warm cursor-pointer hover:shadow-warm-lg transition-shadow"
          >
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-full bg-soft-500 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-medium text-soft-700">AI 温柔复盘</span>
            </div>
            <p className="text-gray-600 text-sm leading-relaxed mb-4">
              {completedCount === 0 ? (
                <>
                  今天还没有开始打卡呢。不过没关系，即使现在是休息时间，
                  也是在为明天蓄力。等你准备好了，从一个小习惯开始就好～
                </>
              ) : completedCount === totalCount ? (
                <>
                  今天完成了所有习惯，太棒了！🎉 但我想说的是，
                  即使今天只完成了一半，你也在前进。保持节奏，
                  给自己一些休息的空间，这也是成长的一部分。
                </>
              ) : (
                <>
                  今天已经完成了{completedCount}个习惯，这已经是{progressPercent}%的进步了！
                  你说这是"摇摇晃晃"，但我觉得晃着晃着也在往前走呀。
                  那些没完成的习惯，也许今天身体在说"我需要休息"。
                </>
              )}
            </p>
            <div className="flex items-center gap-1 text-sm text-soft-600 hover:text-soft-700">
              <span>查看完整复盘</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </motion.div>
        </Link>
      </section>

      {/* 添加习惯弹窗 */}
      <AddHabitModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={addHabit}
      />

      {/* 底部导航 */}
      <BottomNav />
    </div>
  );
}

// 习惯卡片组件
function HabitCard({
  habit,
  isCompleted,
  onCheckIn,
}: {
  habit: Habit;
  isCompleted: boolean;
  onCheckIn: () => void;
}) {
  return (
    <motion.button
      onClick={onCheckIn}
      className={`w-full p-4 rounded-xl flex items-center gap-4 transition-all ${
        isCompleted
          ? "bg-gradient-to-r from-calm-50 to-calm-100 shadow-soft"
          : "bg-white shadow-soft hover:shadow-warm"
      }`}
      whileTap={{ scale: 0.98 }}
    >
      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl transition-transform ${
          isCompleted ? "scale-90" : ""
        }`}
        style={{ backgroundColor: `${habit.color}20` }}
      >
        {habit.icon}
      </div>
      <div className="flex-1 text-left">
        <h3
          className={`font-medium transition-colors ${
            isCompleted ? "text-gray-400 line-through" : "text-gray-800"
          }`}
        >
          {habit.name}
        </h3>
        <div className="flex items-center gap-2 mt-1">
          <Clock className="w-3 h-3 text-gray-400" />
          <span className="text-xs text-gray-400">每日</span>
        </div>
      </div>
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
          isCompleted
            ? "bg-calm-500"
            : "border-2 border-gray-200"
        }`}
      >
        {isCompleted && <Check className="w-5 h-5 text-white" />}
      </div>
    </motion.button>
  );
}

// 添加习惯弹窗
function AddHabitModal({
  isOpen,
  onClose,
  onAdd,
}: {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (name: string, icon: string, color: string) => void;
}) {
  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("⭐");
  const [selectedColor, setSelectedColor] = useState("#f19432");

  const ICONS = ["⭐", "🌅", "💪", "📚", "🏃", "💧", "🧘", "🎨", "✍️", "🎵", "🍎", "💤"];
  const COLORS = ["#f19432", "#22c55e", "#d946ef", "#facc15", "#e879f9", "#3b82f6"];

  const handleSubmit = () => {
    if (name.trim()) {
      onAdd(name, selectedIcon, selectedColor);
      setName("");
      setSelectedIcon("⭐");
      setSelectedColor("#f19432");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
      />
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        className="relative w-full max-w-lg bg-white rounded-t-3xl p-6 pb-10"
      >
        <div className="w-12 h-1 bg-gray-200 rounded-full mx-auto mb-6" />

        <h2 className="text-xl font-semibold text-gray-800 mb-6">添加新习惯</h2>

        {/* 习惯名称 */}
        <div className="mb-6">
          <label className="block text-sm text-gray-500 mb-2">习惯名称</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例如：早起、阅读、运动..."
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary-400 focus:outline-none transition-colors"
          />
        </div>

        {/* 选择图标 */}
        <div className="mb-6">
          <label className="block text-sm text-gray-500 mb-2">选择图标</label>
          <div className="flex flex-wrap gap-2">
            {ICONS.map((icon) => (
              <button
                key={icon}
                onClick={() => setSelectedIcon(icon)}
                className={`w-12 h-12 rounded-xl text-2xl flex items-center justify-center transition-all ${
                  selectedIcon === icon
                    ? "bg-primary-100 ring-2 ring-primary-400"
                    : "bg-gray-50 hover:bg-gray-100"
                }`}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>

        {/* 选择颜色 */}
        <div className="mb-8">
          <label className="block text-sm text-gray-500 mb-2">选择颜色</label>
          <div className="flex gap-3">
            {COLORS.map((color) => (
              <button
                key={color}
                onClick={() => setSelectedColor(color)}
                className={`w-10 h-10 rounded-full transition-all ${
                  selectedColor === color ? "ring-2 ring-offset-2 ring-gray-400" : ""
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        {/* 提交按钮 */}
        <button
          onClick={handleSubmit}
          disabled={!name.trim()}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-primary-500 to-warm-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
        >
          添加习惯
        </button>
      </motion.div>
    </div>
  );
}
