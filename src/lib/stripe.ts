import Stripe from "stripe";

// 服务端 Stripe 客户端
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2023-10-16",
});

// 价格配置
export const PRICING = {
  monthly: {
    priceId: process.env.STRIPE_PREMIUM_MONTHLY_PRICE_ID || "",
    amount: 499, // $4.99
    interval: "month" as const,
    name: "Premium 月度订阅",
  },
  yearly: {
    priceId: process.env.STRIPE_PREMIUM_YEARLY_PRICE_ID || "",
    amount: 4999, // $49.99 (约 $4.17/月，省 17%)
    interval: "year" as const,
    name: "Premium 年度订阅",
  },
};

// 检查是否配置了 Stripe
export function isStripeConfigured(): boolean {
  return !!(
    process.env.STRIPE_SECRET_KEY &&
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY &&
    process.env.STRIPE_PREMIUM_MONTHLY_PRICE_ID
  );
}
