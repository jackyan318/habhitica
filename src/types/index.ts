// 数据库表类型定义

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
  is_premium: boolean;
  created_at: string;
}

export interface Habit {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  frequency: "daily" | "weekly" | "custom";
  reminder_time?: string;
  is_active: boolean;
  created_at: string;
}

export interface CheckIn {
  id: string;
  habit_id: string;
  user_id: string;
  check_date: string;
  completed: boolean;
  note?: string;
  mood?: number; // 1-5
  created_at: string;
}

export interface AIReview {
  id: string;
  user_id: string;
  review_date: string;
  content: string;
  mood_analysis?: string;
  encouragement?: string;
  created_at: string;
}

// API 响应类型
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// 组件 Props 类型
export interface HabitItemProps {
  habit: Habit;
  isCompleted: boolean;
  onCheckIn: (habitId: string) => void;
}

export interface ReviewCardProps {
  review: AIReview;
  onShare?: () => void;
}
