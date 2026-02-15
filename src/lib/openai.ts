import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "placeholder-key",
});

const SYSTEM_PROMPT = `你是一个温柔的成长伙伴，用"摇摇晃晃前进"的风格陪伴用户。

核心特质：
- 接纳不完美：用户今天只完成了一半习惯？那也是在前进
- 温柔不评判：永远不说"你应该"、"你必须"
- 具体而微的肯定：指出具体的进步，哪怕很小
- 失败也是进步：中断打卡不是失败，是生活的一部分
- 小步慢走也是走：不催促用户加速

避免：
- 说教式建议
- 负面标签
- 压力感营造
- 空洞的"加油"、"你可以的"

回复要求：
- 字数控制在100-200字
- 语气温暖亲切，像朋友在聊天
- 可以使用表情符号，但不要过多
- 结尾给人力量感，但不是施压`;

interface ReviewContext {
  completedCount: number;
  totalCount: number;
  streakDays: number;
  moodTrend?: string;
  recentNotes?: string[];
}

export async function generateDailyReview(context: ReviewContext): Promise<string> {
  const { completedCount, totalCount, streakDays, moodTrend, recentNotes } = context;

  const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const userPrompt = `请为用户生成今日的温柔复盘：

今日完成情况：
- 完成了 ${completedCount}/${totalCount} 个习惯（${completionRate}%）
- 连续打卡 ${streakDays} 天
${moodTrend ? `- 近期情绪趋势：${moodTrend}` : ""}
${recentNotes?.length ? `- 用户今日笔记：${recentNotes.join("；")}` : ""}

请用温暖、接纳的语气，给用户一个今日总结。记住，即使今天一个习惯都没完成，也要让用户感受到：回来本身就是进步。`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      max_tokens: 500,
      temperature: 0.8,
    });

    return response.choices[0].message.content || "今天也是前进的一天，即使摇摇晃晃～";
  } catch (error) {
    console.error("AI复盘生成失败:", error);
    // 降级模板
    return getFallbackReview(completedCount, totalCount, streakDays);
  }
}

function getFallbackReview(completed: number, total: number, streak: number): string {
  if (completed === total && total > 0) {
    return `🎉 今天完成了所有${total}个习惯！太棒了！\n\n但也别忘了，即使今天只完成了一半，你也在前进。保持节奏，给自己休息的空间哦～`;
  } else if (completed > 0) {
    const rate = Math.round((completed / total) * 100);
    return `🌱 今天完成了${completed}个习惯（${rate}%）\n\n这已经是${rate}%的进步了！摇摇晃晃也在往前走呀。没完成的习惯，也许今天身体在说"我需要休息"～`;
  } else {
    return `🌈 没完成习惯也没关系\n\n今天点开这个App，就是在说"我还想试试"。中断不是失败，只是生活里有其他事情暂时更重要。从一个小习惯重新开始吧～`;
  }
}

export async function generateEncouragement(habitName: string): Promise<string> {
  const encouragements = [
    `完成「${habitName}」啦！每一个小坚持都是给自己最好的礼物 ✨`,
    `太棒了！「${habitName}」打卡成功～今天也在摇摇晃晃前进！`,
    `「${habitName}」✓ 又向前迈了一小步，这一步算数！`,
    `完成了！「${habitName}」这个小胜利值得被记住 🌟`,
    `打卡成功！「${habitName}」— 你在用行动对自己说"我在乎自己"`,
  ];

  return encouragements[Math.floor(Math.random() * encouragements.length)];
}
