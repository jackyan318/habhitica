import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "HabitFlow - AI习惯成长伙伴",
  description: "摇摇晃晃，也要前进。每天用温柔的AI复盘陪伴你的成长之旅。",
  keywords: ["习惯养成", "打卡", "AI复盘", "个人成长", "习惯追踪"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={inter.className}>
        <div className="min-h-screen flex flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
