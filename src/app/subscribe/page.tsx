"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Crown,
  Sparkles,
  Star,
  Check,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

const FEATURES = [
  { icon: Sparkles, text: "每日深度 AI 复盘" },
  { icon: Star, text: "个性化成长建议" },
  { icon: Star, text: "情绪趋势分析图表" },
  { icon: Check, text: "无限习惯数量" },
  { icon: Check, text: "数据导出功能" },
  { icon: Check, text: "优先客服支持" },
];

export default function SubscribePage() {
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "yearly">("monthly");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 认证保护
  if (authLoading) {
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
    router.push("/login");
    return null;
  }

  const handleSubscribe = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id,
          email: user?.email,
          plan: selectedPlan,
        }),
      });

      const data = await response.json();

      if (data.success && data.data.url) {
        // 跳转到 Stripe 支付页面
        window.location.href = data.data.url;
      } else {
        setError(data.error || "创建支付失败，请重试");
      }
    } catch (err) {
      setError("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  };

  const monthlyPrice = 4.99;
  const yearlyPrice = 49.99;
  const yearlyMonthlyEquivalent = (yearlyPrice / 12).toFixed(2);

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-soft-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-lg border-b border-gray-100">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/profile" className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </Link>
          <h1 className="text-lg font-semibold text-gray-800">升级 Premium</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 pb-24">
        {/* Hero */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-yellow-400 to-orange-400 flex items-center justify-center">
            <Crown className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            解锁全部高级功能
          </h2>
          <p className="text-gray-500">
            让 AI 更好地陪伴你的成长之旅
          </p>
        </div>

        {/* 功能列表 */}
        <div className="bg-white rounded-2xl p-5 shadow-soft mb-6">
          <h3 className="font-semibold text-gray-800 mb-4">Premium 会员权益</h3>
          <div className="space-y-3">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-primary-600" />
                  </div>
                  <span className="text-gray-700">{feature.text}</span>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* 价格选择 */}
        <div className="space-y-3 mb-6">
          {/* 年度订阅 */}
          <button
            onClick={() => setSelectedPlan("yearly")}
            className={`w-full p-5 rounded-2xl border-2 transition-all relative ${
              selectedPlan === "yearly"
                ? "border-primary-400 bg-primary-50"
                : "border-gray-200 bg-white hover:border-gray-300"
            }`}
          >
            <div className="absolute -top-3 left-4 px-3 py-1 bg-gradient-to-r from-primary-500 to-warm-500 text-white text-xs font-medium rounded-full">
              省 17%
            </div>
            <div className="flex items-center justify-between">
              <div className="text-left">
                <p className="font-semibold text-gray-800">年度订阅</p>
                <p className="text-sm text-gray-500">
                  约 ${yearlyMonthlyEquivalent}/月
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-800">
                  ${yearlyPrice}
                </p>
                <p className="text-sm text-gray-500">/年</p>
              </div>
            </div>
            {selectedPlan === "yearly" && (
              <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center">
                <Check className="w-4 h-4 text-white" />
              </div>
            )}
          </button>

          {/* 月度订阅 */}
          <button
            onClick={() => setSelectedPlan("monthly")}
            className={`w-full p-5 rounded-2xl border-2 transition-all ${
              selectedPlan === "monthly"
                ? "border-primary-400 bg-primary-50"
                : "border-gray-200 bg-white hover:border-gray-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="text-left">
                <p className="font-semibold text-gray-800">月度订阅</p>
                <p className="text-sm text-gray-500">随时取消</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-800">
                  ${monthlyPrice}
                </p>
                <p className="text-sm text-gray-500">/月</p>
              </div>
            </div>
            {selectedPlan === "monthly" && (
              <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center">
                <Check className="w-4 h-4 text-white" />
              </div>
            )}
          </button>
        </div>

        {/* 错误提示 */}
        {error && (
          <p className="text-red-500 text-sm text-center mb-4">{error}</p>
        )}

        {/* 订阅按钮 */}
        <button
          onClick={handleSubscribe}
          disabled={loading}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-primary-500 to-warm-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-opacity flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>处理中...</span>
            </>
          ) : (
            <span>立即订阅</span>
          )}
        </button>

        {/* 说明 */}
        <p className="text-xs text-gray-400 text-center mt-4">
          订阅将通过 Stripe 安全支付。你可以随时在账户设置中取消订阅。
        </p>

        {/* 恢复购买 */}
        <Link
          href="/profile"
          className="block text-center text-sm text-primary-500 mt-4 hover:underline"
        >
          已是会员？返回个人中心
        </Link>
      </main>
    </div>
  );
}
