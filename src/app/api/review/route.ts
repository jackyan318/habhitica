import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase";
import { generateDailyReview } from "@/lib/openai";

// POST /api/review - 生成/获取 AI 复盘
export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "缺少用户ID" },
        { status: 400 }
      );
    }

    const supabase = createServerClient();
    const today = new Date().toISOString().split("T")[0];

    // 检查是否已有今日复盘
    const { data: existingReview } = await supabase
      .from("ai_reviews")
      .select("*")
      .eq("user_id", userId)
      .eq("review_date", today)
      .single();

    if (existingReview) {
      return NextResponse.json({
        success: true,
        data: existingReview,
      });
    }

    // 获取今日打卡数据
    const [habitsResult, checkInsResult] = await Promise.all([
      supabase.from("habits").select("*").eq("user_id", userId).eq("is_active", true),
      supabase.from("check_ins").select("*").eq("user_id", userId).eq("check_date", today),
    ]);

    const habits = habitsResult.data || [];
    const checkIns = checkInsResult.data || [];
    const completedCount = checkIns.filter((c) => c.completed).length;

    // 计算连续打卡天数
    const allCheckIns = await supabase
      .from("check_ins")
      .select("check_date")
      .eq("user_id", userId)
      .eq("completed", true)
      .order("check_date", { ascending: false });

    let streakDays = 0;
    if (allCheckIns.data) {
      const dates = Array.from(new Set(allCheckIns.data.map((c) => c.check_date)));
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      for (let i = 0; i < dates.length; i++) {
        const expectedDate = new Date(today);
        expectedDate.setDate(expectedDate.getDate() - i);
        const expectedDateStr = expectedDate.toISOString().split("T")[0];

        if (dates.includes(expectedDateStr)) {
          streakDays++;
        } else {
          break;
        }
      }
    }

    // 获取用户笔记
    const recentNotes = checkIns
      .filter((c) => c.note)
      .map((c) => c.note);

    // 生成 AI 复盘
    const reviewContent = await generateDailyReview({
      completedCount,
      totalCount: habits.length,
      streakDays,
      recentNotes: recentNotes.length > 0 ? recentNotes : undefined,
    });

    // 保存复盘
    const { data: review, error } = await supabase
      .from("ai_reviews")
      .insert({
        user_id: userId,
        review_date: today,
        content: reviewContent,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data: review,
    });
  } catch (error) {
    console.error("生成复盘失败:", error);
    return NextResponse.json(
      { success: false, error: "生成复盘失败" },
      { status: 500 }
    );
  }
}

// GET /api/review - 获取历史复盘
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "缺少用户ID" },
        { status: 400 }
      );
    }

    const supabase = createServerClient();

    let query = supabase
      .from("ai_reviews")
      .select("*")
      .eq("user_id", userId)
      .order("review_date", { ascending: false });

    if (startDate && endDate) {
      query = query.gte("review_date", startDate).lte("review_date", endDate);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("获取复盘失败:", error);
    return NextResponse.json(
      { success: false, error: "获取失败" },
      { status: 500 }
    );
  }
}
