"use client";

import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { Share2, Download, Check } from "lucide-react";
import ShareButton from "./ShareButton";

interface ShareReviewCardProps {
  completedCount: number;
  totalCount: number;
  streakDays: number;
  reviewContent: string;
  date?: string;
}

export default function ShareReviewCard({
  completedCount,
  totalCount,
  streakDays,
  reviewContent,
  date,
}: ShareReviewCardProps) {
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const displayDate = date || new Date().toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
  });

  const shareText = `【HabitFlow 今日复盘】
${displayDate}
完成 ${completedCount}/${totalCount} 个习惯 (${percent}%)
🔥 连续打卡 ${streakDays} 天

${reviewContent.slice(0, 100)}${reviewContent.length > 100 ? "..." : ""}

摇摇晃晃，也要前进 🌱
#HabitFlow #习惯养成`;

  // 复制为文本
  const copyAsText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("复制失败:", err);
    }
  };

  return (
    <div className="relative">
      {/* 可分享的卡片预览 */}
      <div
        ref={cardRef}
        className="bg-gradient-to-br from-primary-50 to-warm-50 rounded-2xl p-6 border border-primary-100"
      >
        {/* 头部 */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-warm-400 flex items-center justify-center">
              <span className="text-white text-sm">✨</span>
            </div>
            <span className="font-semibold text-gray-800">HabitFlow</span>
          </div>
          <span className="text-sm text-gray-500">{displayDate}</span>
        </div>

        {/* 进度 */}
        <div className="flex items-center gap-4 mb-4">
          <div className="flex-1">
            <div className="flex items-baseline gap-1 mb-1">
              <span className="text-3xl font-bold text-primary-600">{percent}%</span>
              <span className="text-sm text-gray-500">完成率</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-primary-400 to-warm-400 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${percent}%` }}
              />
            </div>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-500">{streakDays}</p>
            <p className="text-xs text-gray-500">连续天</p>
          </div>
        </div>

        {/* 复盘内容 */}
        <p className="text-sm text-gray-600 leading-relaxed mb-4">
          {reviewContent}
        </p>

        {/* 底部 */}
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>摇摇晃晃，也要前进</span>
          <span>🌱</span>
        </div>
      </div>

      {/* 分享操作 */}
      <div className="flex items-center gap-3 mt-4">
        <ShareButton
          text={shareText}
          className="flex-1 justify-center"
        />

        <button
          onClick={copyAsText}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl transition-all ${
            copied
              ? "bg-green-100 text-green-600"
              : "bg-white shadow-soft hover:shadow-warm text-gray-600"
          }`}
        >
          {copied ? (
            <>
              <Check className="w-4 h-4" />
              <span className="text-sm font-medium">已复制</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span className="text-sm font-medium">复制文本</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
