import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase";
import { generateDailyReview, generateEncouragement } from "@/lib/openai";

// POST /api/checkin - 打卡
export async function POST(request: NextRequest) {
  try {
    const { habitId, userId, completed, note, mood } = await request.json();

    if (!habitId || !userId) {
      return NextResponse.json(
        { success: false, error: "缺少必要参数" },
        { status: 400 }
      );
    }

    const supabase = createServerClient();
    const today = new Date().toISOString().split("T")[0];

    // 检查是否已有打卡记录
    const { data: existing } = await supabase
      .from("check_ins")
      .select("*")
      .eq("habit_id", habitId)
      .eq("check_date", today)
      .single();

    let checkIn;
    if (existing) {
      // 更新
      const { data, error } = await supabase
        .from("check_ins")
        .update({ completed, note, mood })
        .eq("id", existing.id)
        .select()
        .single();

      if (error) throw error;
      checkIn = data;
    } else {
      // 创建
      const { data, error } = await supabase
        .from("check_ins")
        .insert({
          habit_id: habitId,
          user_id: userId,
          check_date: today,
          completed,
          note,
          mood,
        })
        .select()
        .single();

      if (error) throw error;
      checkIn = data;
    }

    // 如果完成，生成鼓励语
    let encouragement = null;
    if (completed) {
      const { data: habit } = await supabase
        .from("habits")
        .select("name")
        .eq("id", habitId)
        .single();

      if (habit) {
        encouragement = await generateEncouragement(habit.name);
      }
    }

    return NextResponse.json({
      success: true,
      data: { checkIn, encouragement },
    });
  } catch (error) {
    console.error("打卡失败:", error);
    return NextResponse.json(
      { success: false, error: "打卡失败，请重试" },
      { status: 500 }
    );
  }
}

// GET /api/checkin - 获取今日打卡记录
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "缺少用户ID" },
        { status: 400 }
      );
    }

    const supabase = createServerClient();
    const today = new Date().toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("check_ins")
      .select("*")
      .eq("user_id", userId)
      .eq("check_date", today);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("获取打卡记录失败:", error);
    return NextResponse.json(
      { success: false, error: "获取失败" },
      { status: 500 }
    );
  }
}
