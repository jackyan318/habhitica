"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Target, Calendar, Heart } from "lucide-react";

export default function BottomNav() {
  const pathname = usePathname();

  const navItems = [
    { id: "home", icon: Target, label: "今日", href: "/" },
    { id: "calendar", icon: Calendar, label: "日历", href: "/calendar" },
    { id: "profile", icon: Heart, label: "我的", href: "/profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-lg border-t border-gray-100 z-50">
      <div className="max-w-lg mx-auto flex justify-around py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-6 py-2 transition-colors ${
                isActive ? "text-primary-500" : "text-gray-400 hover:text-gray-600"
              }`}
            >
              <Icon className={`w-6 h-6 ${isActive ? "stroke-[2.5]" : ""}`} />
              <span className="text-xs">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
