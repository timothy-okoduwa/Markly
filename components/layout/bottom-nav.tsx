// components/layout/bottom-nav.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Home,
  LayoutGrid,
  Plus,
  CalendarDays,
  BarChart3,
  Droplets,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TrackerForm } from "@/components/trackers/tracker-form";
import { useTrackers } from "@/hooks/use-trackers";
import { useUserPrefs } from "@/hooks/use-user-prefs";
import { SPRING_SNAPPY } from "@/components/motion/primitives";
import { TrackerInput } from "@/lib/types";

export function BottomNav() {
  const pathname = usePathname();
  const [createOpen, setCreateOpen] = useState(false);
  const { createTracker } = useTrackers();
  const { showCycleTracker } = useUserPrefs();

  // Hide floating nav during full-screen onboarding
  if (pathname.startsWith("/onboarding")) {
    return null;
  }

  const handleCreate = async (input: TrackerInput) => {
    await createTracker(input);
  };

  const navItems = [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/trackers", label: "Explore", icon: LayoutGrid },
    showCycleTracker
      ? { href: "/cycle", label: "Cycle", icon: Droplets }
      : { href: "/calendar", label: "Calendar", icon: CalendarDays },
    { href: "/stats", label: "Stats", icon: BarChart3 },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  return (
    <>
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pointer-events-none px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <div className="liquid-glass-pill pointer-events-auto flex items-center gap-1 rounded-[30px] px-2.5 py-2">
          {navItems.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center justify-center h-11 w-12 rounded-[20px] transition-colors",
                  active
                    ? "text-white dark:text-[#111518]"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-active-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-[20px] bg-[#111518] dark:bg-[#E2D6FA] shadow-sm"
                  />
                )}
                <Icon
                  className="relative z-10 h-[20px] w-[20px]"
                  strokeWidth={active ? 2.2 : 1.8}
                />
              </Link>
            );
          })}

          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.9 }}
            transition={SPRING_SNAPPY}
            onClick={() => setCreateOpen(true)}
            aria-label="Create new habit"
            className="flex items-center justify-center h-11 w-12 rounded-[20px] bg-[#E2D6FA] text-[#111518] dark:bg-[#3A2E57] dark:text-[#F4F3FA] shadow-xs mx-0.5"
          >
            <Plus className="h-[21px] w-[21px]" strokeWidth={2.4} />
          </motion.button>

          {navItems.slice(2).map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center justify-center h-11 w-12 rounded-[20px] transition-colors",
                  active
                    ? "text-white dark:text-[#111518]"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-active-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-[20px] bg-[#111518] dark:bg-[#E2D6FA] shadow-sm"
                  />
                )}
                <Icon
                  className="relative z-10 h-[20px] w-[20px]"
                  strokeWidth={active ? 2.2 : 1.8}
                />
              </Link>
            );
          })}
        </div>
      </nav>

      <TrackerForm
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={handleCreate}
      />
    </>
  );
}
