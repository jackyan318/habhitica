import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createServerClient } from "@/lib/supabase";

// POST /api/stripe/webhook - 处理 Stripe Webhook
export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = headers().get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { success: false, error: "缺少签名" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET || ""
    );
  } catch (error) {
    console.error("Webhook 签名验证失败:", error);
    return NextResponse.json(
      { success: false, error: "签名验证失败" },
      { status: 400 }
    );
  }

  const supabase = createServerClient();

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;

        if (userId) {
          // 更新用户为 Premium
          await supabase
            .from("profiles")
            .update({
              is_premium: true,
              stripe_subscription_id: session.subscription as string,
            })
            .eq("id", userId);

          console.log(`用户 ${userId} 已升级为 Premium`);
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        // 查找用户
        const { data: profile } = await supabase
          .from("profiles")
          .select("id")
          .eq("stripe_customer_id", customerId)
          .single();

        if (profile) {
          const isActive = subscription.status === "active";
          await supabase
            .from("profiles")
            .update({
              is_premium: isActive,
              stripe_subscription_id: subscription.id,
            })
            .eq("id", profile.id);
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        // 查找用户并取消 Premium
        const { data: profile } = await supabase
          .from("profiles")
          .select("id")
          .eq("stripe_customer_id", customerId)
          .single();

        if (profile) {
          await supabase
            .from("profiles")
            .update({
              is_premium: false,
              stripe_subscription_id: null,
            })
            .eq("id", profile.id);

          console.log(`用户 ${profile.id} 的 Premium 已过期`);
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        console.log(`客户 ${customerId} 支付失败`);

        // 可以在这里发送邮件通知用户
        break;
      }

      default:
        console.log(`未处理的事件类型: ${event.type}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("处理 Webhook 失败:", error);
    return NextResponse.json(
      { success: false, error: "处理失败" },
      { status: 500 }
    );
  }
}
