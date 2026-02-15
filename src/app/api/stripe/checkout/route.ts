import { NextRequest, NextResponse } from "next/server";
import { stripe, PRICING } from "@/lib/stripe";
import { createServerClient } from "@/lib/supabase";

// POST /api/stripe/checkout - 创建 Stripe Checkout 会话
export async function POST(request: NextRequest) {
  try {
    const { userId, email, plan } = await request.json();

    if (!userId || !email) {
      return NextResponse.json(
        { success: false, error: "缺少用户信息" },
        { status: 400 }
      );
    }

    // 获取价格配置
    const pricing = plan === "yearly" ? PRICING.yearly : PRICING.monthly;

    if (!pricing.priceId) {
      return NextResponse.json(
        { success: false, error: "价格配置错误" },
        { status: 500 }
      );
    }

    // 获取或创建 Stripe 客户
    const supabase = createServerClient();
    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", userId)
      .single();

    let customerId = profile?.stripe_customer_id;

    if (!customerId) {
      // 创建新的 Stripe 客户
      const customer = await stripe.customers.create({
        email,
        metadata: {
          supabaseUserId: userId,
        },
      });
      customerId = customer.id;

      // 保存客户 ID 到数据库
      await supabase
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("id", userId);
    }

    // 创建 Checkout 会话
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: pricing.priceId,
          quantity: 1,
        },
      ],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/profile?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/profile?canceled=true`,
      metadata: {
        userId,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        sessionId: session.id,
        url: session.url,
      },
    });
  } catch (error) {
    console.error("创建支付会话失败:", error);
    return NextResponse.json(
      { success: false, error: "创建支付会话失败" },
      { status: 500 }
    );
  }
}
