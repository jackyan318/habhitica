"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Sparkles, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { useAuth } from "@/lib/auth";
import { useHabits } from "@/lib/hooks/useHabits";
import ShareReviewCard from "@/components/ShareReviewCard";
import { generateDailyReview } from "@/lib/openai";
import { supabase } from "@/lib/supabase";

export default function ReviewPage() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { stats, todayCheckIns } = useHabits(user?.id || null);
  const [review, setReview] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);

  useEffect(() => {
    async function loadReview() {
      if (!user?.id) return;

      setLoading(true);
      try {
        const today = format(new Date(), "yyyy-MM-dd");

        // 先尝试获取已有的复盘
        const { data: existingReview } = await supabase
          .from("ai_reviews")
          .select("*")
          .eq("user_id", user.id)
          .eq("review_date", today)
          .single();

        if (existingReview) {
          setReview(existingReview.content);
        } else {
          // 生成新的复盘
          const notes = todayCheckIns
            .filter((c) => c.note)
            .map((c) => c.note);

          const content = await generateDailyReview({
            completedCount: stats.completed,
            totalCount: stats.total,
            streakDays: 0, // TODO: 获取实际连续天数
            recentNotes: notes.length > 0 ? notes : undefined,
          });

          setReview(content);

          // 保存到数据库
          await supabase.from("ai_reviews").insert({
            user_id: user.id,
            review_date: today,
            content,
          });
        }
      } catch (error) {
        console.error("加载复盘失败:", error);
      } finally {
        setLoading(false);
      }
    }

    if (isAuthenticated) {
      loadReview();
    }
  }, [user?.id, isAuthenticated, stats, todayCheckIns]);

  // 认证保护
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // 重新生成复盘
  const handleRegenerate = async () => {
    if (!user?.id || regenerating) return;

    setRegenerating(true);
    try {
      const notes = todayCheckIns
        .filter((c) => c.note)
        .map((c) => c.note);

      const content = await generateDailyReview({
        completedCount: stats.completed,
        totalCount: stats.total,
        streakDays: 0,
        recentNotes: notes.length > 0 ? notes : undefined,
      });

      setReview(content);

      // 更新数据库
      const today = format(new Date(), "yyyy-MM-dd");
      await supabase
        .from("ai_reviews")
        .update({ content })
        .eq("user_id", user.id)
        .eq("review_date", today);
    } catch (error) {
      console.error("重新生成失败:", error);
    } finally {
      setRegenerating(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary-400 to-warm-400 animate-pulse" />
          <p className="text-gray-500">AI 正在思考中...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const today = format(new Date(), "M月d日 EEEE", { locale: zhCN });

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-soft-50 pb-24">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-lg border-b border-gray-100">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </Link>
            <div>
              <h1 className="text-lg font-semibold text-gray-800">AI 温柔复盘</h1>
              <p className="text-xs text-gray-500">{today}</p>
            </div>
          </div>
          <button
            onClick={handleRegenerate}
            disabled={regenerating}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50"
            title="重新生成"
          >
            <RefreshCw
              className={`w-5 h-5 text-gray-500 ${regenerating ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6">
        {/* 进度概览 */}
        <div className="bg-white rounded-2xl p-5 shadow-soft mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary-600" />
              </div>
              <span className="font-medium text-gray-800">今日进度</span>
            </div>
            <span className="text-2xl font-bold text-primary-600">
              {stats.percent}%
            </span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-primary-400 to-warm-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${stats.percent}%` }}
            />
          </div>
          <p className="text-sm text-gray-500 mt-2">
            完成 {stats.completed}/{stats.total} 个习惯
          </p>
        </div>

        {/* AI 复盘内容 */}
        <div className="bg-white rounded-2xl p-5 shadow-soft mb-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-full bg-soft-500 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-medium text-gray-800">AI 的温柔话语</span>
          </div>
          <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
            {review}
          </p>
        </div>

        {/* 分享卡片 */}
        <h3 className="text-sm font-medium text-gray-500 mb-3">分享你的成长</h3>
        <ShareReviewCard
          completedCount={stats.completed}
          totalCount={stats.total}
          streakDays={0}
          reviewContent={review}
        />

        {/* 提示 */}
        <p className="text-xs text-gray-400 text-center mt-6">
          AI 复盘基于你的打卡数据生成，每天都不同哦～
        </p>
      </main>
    </div>
  );
}
