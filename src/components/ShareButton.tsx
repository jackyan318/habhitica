"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Share2, X, Twitter, Link2, Check } from "lucide-react";

interface ShareButtonProps {
  text?: string;
  url?: string;
  hashtags?: string[];
  className?: string;
}

export default function ShareButton({
  text = "我正在用 HabitFlow 养成好习惯！摇摇晃晃，也要前进 🌱",
  url,
  hashtags = ["HabitFlow", "习惯养成", "自我成长"],
  className = "",
}: ShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = url || (typeof window !== "undefined" ? window.location.origin : "");

  // 分享到 Twitter/X
  const shareToTwitter = () => {
    const twitterUrl = new URL("https://twitter.com/intent/tweet");
    twitterUrl.searchParams.set("text", text);
    twitterUrl.searchParams.set("url", shareUrl);
    twitterUrl.searchParams.set("hashtags", hashtags.join(","));
    window.open(twitterUrl.toString(), "_blank", "width=600,height=400");
    setIsOpen(false);
  };

  // 复制链接
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setIsOpen(false);
      }, 1500);
    } catch (err) {
      console.error("复制失败:", err);
    }
  };

  // Web Share API（移动端原生分享）
  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "HabitFlow",
          text,
          url: shareUrl,
        });
        setIsOpen(false);
      } catch (err) {
        console.error("分享取消或失败:", err);
      }
    }
  };

  // 如果支持原生分享，优先使用
  const handleShare = () => {
    if (navigator.share) {
      nativeShare();
    } else {
      setIsOpen(true);
    }
  };

  return (
    <>
      {/* 分享按钮 */}
      <button
        onClick={handleShare}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl bg-white shadow-soft hover:shadow-warm transition-all text-gray-600 hover:text-primary-500 ${className}`}
      >
        <Share2 className="w-4 h-4" />
        <span className="text-sm font-medium">分享</span>
      </button>

      {/* 分享弹窗 */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            {/* 遮罩 */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/30"
              onClick={() => setIsOpen(false)}
            />

            {/* 弹窗内容 */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="relative w-full max-w-lg bg-white rounded-t-3xl p-6 pb-10"
            >
              {/* 拖动条 */}
              <div className="w-12 h-1 bg-gray-200 rounded-full mx-auto mb-6" />

              {/* 标题 */}
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">分享到</h3>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              {/* 分享选项 */}
              <div className="grid grid-cols-4 gap-4">
                {/* Twitter/X */}
                <button
                  onClick={shareToTwitter}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  <div className="w-14 h-14 rounded-full bg-black flex items-center justify-center">
                    <Twitter className="w-7 h-7 text-white" />
                  </div>
                  <span className="text-xs text-gray-600">X (Twitter)</span>
                </button>

                {/* 复制链接 */}
                <button
                  onClick={copyLink}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center">
                    {copied ? (
                      <Check className="w-7 h-7 text-green-500" />
                    ) : (
                      <Link2 className="w-7 h-7 text-gray-600" />
                    )}
                  </div>
                  <span className="text-xs text-gray-600">
                    {copied ? "已复制" : "复制链接"}
                  </span>
                </button>

                {/* 更多选项占位 */}
                <div className="flex flex-col items-center gap-2 p-4 rounded-xl opacity-50">
                  <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center">
                    <span className="text-2xl">📱</span>
                  </div>
                  <span className="text-xs text-gray-400">即将支持</span>
                </div>

                <div className="flex flex-col items-center gap-2 p-4 rounded-xl opacity-50">
                  <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center">
                    <span className="text-2xl">💬</span>
                  </div>
                  <span className="text-xs text-gray-400">即将支持</span>
                </div>
              </div>

              {/* 分享文案预览 */}
              <div className="mt-6 p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-500 mb-1">分享内容预览</p>
                <p className="text-gray-700 text-sm">{text}</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
