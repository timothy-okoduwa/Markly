// app/(protected)/dashboard/page.tsx
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useTrackers } from "@/hooks/use-trackers";
import { useAllEntries } from "@/hooks/use-all-entries";
import { usePWA } from "@/hooks/use-pwa";
import { useUserPrefs } from "@/hooks/use-user-prefs";
import { StatsService } from "@/services/stats.service";
import { TrackerForm } from "@/components/trackers/tracker-form";
import {
  MotionPage,
  MotionStagger,
  MotionItem,
  SPRING_SNAPPY,
  SPRING_GENTLE,
  SPRING_BOUNCY,
} from "@/components/motion/primitives";
import { Tracker, TrackerInput } from "@/lib/types";
import {
  getTrackerPastelTheme,
  getTrackerEmoji,
  formatReminderTime,
} from "@/lib/constants";
import {
  format,
  startOfWeek,
  addDays,
  isSameDay,
  isAfter,
  startOfDay,
} from "date-fns";
import {
  Bell,
  SlidersHorizontal,
  Heart,
  ArrowUpRight,
  Check,
  Plus,
  Flame,
  Calendar as CalendarIcon,
  MoreHorizontal,
  Pencil,
  Trash2,
  Clock,
  Sparkles,
  Droplets,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const DAY_PILL_COLORS = [
  "bg-[#EDE0E8] dark:bg-[#31232E]", // Mon
  "bg-[#E2D6FA] dark:bg-[#2A223D]", // Tue
  "bg-[#EFE9DB] dark:bg-[#2E2A20]", // Wed
  "bg-[#D8EAE8] dark:bg-[#1C2F2E]", // Thu
  "bg-[#DCEBF8] dark:bg-[#1E2B3A]", // Fri
  "bg-[#FAE4D3] dark:bg-[#34251C]", // Sat
  "bg-[#EDE0E8] dark:bg-[#31232E]", // Sun
];

export default function DashboardPage() {
  const { user } = useAuth();
  const {
    trackers,
    loading: trackersLoading,
    createTracker,
    updateTracker,
    deleteTracker,
  } = useTrackers();
  const {
    allTrackerEntries,
    loading: entriesLoading,
    getCountForDate,
    toggleEntryForDate,
  } = useAllEntries(trackers);
  const { isSubscribed, subscribeToPush, pushLoading } = usePWA(user?.uid);
  const { prefs } = useUserPrefs();

  const today = useMemo(() => startOfDay(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editingTracker, setEditingTracker] = useState<Tracker | null>(null);
  const [deletingTracker, setDeletingTracker] = useState<Tracker | null>(null);

  const selectedDateStr = format(selectedDate, "yyyy-MM-dd");
  const isSelectedToday = isSameDay(selectedDate, today);

  const weekDays = useMemo(() => {
    const start = startOfWeek(today, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [today]);

  const weeklyBars = useMemo(() => {
    const total = Math.max(1, trackers.length);
    return weekDays.map((day) => {
      const ds = format(day, "yyyy-MM-dd");
      let completedHabits = 0;
      allTrackerEntries.forEach(({ tracker, entries }) => {
        const goal = Math.max(1, tracker.goalCount ?? 1);
        const count = entries.filter((e) => e.date === ds).length;
        if (count >= goal) completedHabits++;
      });
      const ratio = trackers.length > 0 ? completedHabits / total : 0;
      return {
        day,
        dateStr: ds,
        label: format(day, "EEE"),
        completedHabits,
        ratio,
      };
    });
  }, [weekDays, trackers.length, allTrackerEntries]);

  const streakMap = useMemo(() => {
    const map = new Map<string, number>();
    allTrackerEntries.forEach(({ tracker, entries }) => {
      const s = StatsService.calculateStats(entries);
      map.set(tracker.id, s.currentStreak);
    });
    return map;
  }, [allTrackerEntries]);

  const filteredTrackers = useMemo(() => {
    return trackers.filter((t) => {
      const goal = Math.max(1, t.goalCount ?? 1);
      const count = getCountForDate(t.id, selectedDateStr);
      const done = count >= goal;
      if (filter === "done") return done;
      if (filter === "pending") return !done;
      return true;
    });
  }, [trackers, filter, getCountForDate, selectedDateStr]);

  const completedSelectedCount = useMemo(() => {
    return trackers.filter((t) => {
      const goal = Math.max(1, t.goalCount ?? 1);
      return getCountForDate(t.id, selectedDateStr) >= goal;
    }).length;
  }, [trackers, getCountForDate, selectedDateStr]);

  const firstName =
    prefs.preferredName || user?.displayName?.split(" ")[0] || "Friend";
  const initials = firstName.slice(0, 2).toUpperCase();
  const dashboardMascot =
    trackers.length > 0 && completedSelectedCount >= trackers.length
      ? "/mascot-cheer.png"
      : completedSelectedCount > 0
        ? "/mascot-happy.png"
        : "/mascot.png";

  const handleQuickBell = async () => {
    if (isSubscribed) {
      toast.success("Push reminders are active on this device!");
      return;
    }
    const res = await subscribeToPush();
    if (res.ok) {
      toast.success(res.message);
    } else {
      toast.info(res.message);
    }
  };

  const handleSaveTracker = async (input: TrackerInput) => {
    if (editingTracker) {
      await updateTracker(editingTracker.id, input);
      setEditingTracker(null);
    } else {
      await createTracker(input);
    }
  };

  const isLoading = trackersLoading && entriesLoading;

  return (
    <MotionPage className="space-y-5 pb-4">
      {/* Top Personalized Header with Liquid Glass Buttons */}
      <header className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/settings" aria-label="Profile and settings">
            <Avatar className="h-11 w-11 ring-2 ring-[#FBE79C] dark:ring-[#3A2E57] shadow-sm">
              <AvatarImage
                src={user?.photoURL || undefined}
                alt={user?.displayName || "Profile"}
              />
              <AvatarFallback className="bg-[#FBE79C] text-[#111518] font-bold text-sm">
                {initials}
              </AvatarFallback>
            </Avatar>
          </Link>
          <div className="min-w-0">
            <p className="text-[15px] font-bold tracking-tight text-foreground truncate">
              Hello, {firstName}!
            </p>
            <div className="flex items-center gap-1.5">
              <Link
                href="/calendar"
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition"
              >
                <CalendarIcon className="h-3.5 w-3.5" />
                <span>{format(selectedDate, "d MMM, yyyy")}</span>
              </Link>
              {!isSelectedToday && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(today)}
                  className="rounded-full bg-[#E2D6FA] dark:bg-[#3A2E57] px-2 py-0.5 text-[10px] font-bold text-[#111518] dark:text-white"
                >
                  Today
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={handleQuickBell}
            disabled={pushLoading}
            aria-label="Enable push reminders"
            className="liquid-glass-button relative flex h-10 w-10 items-center justify-center rounded-full text-foreground"
          >
            <Bell className="h-[18px] w-[18px]" />
            {!isSubscribed && (
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#1C1B26]" />
            )}
          </motion.button>

          <Link
            href="/settings"
            aria-label="Open settings"
            className="liquid-glass-button flex h-10 w-10 items-center justify-center rounded-full text-foreground active:scale-95 transition"
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </header>

      {/* Editorial Headline + Companion Mascot Badge */}
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-[31px] leading-[1.1] font-bold tracking-tight text-foreground">
          Tracking Your
          <br />
          Habits
        </h1>

        <Link
          href="/stats"
          className="liquid-glass flex items-center gap-2 rounded-full pl-1.5 pr-3.5 py-1.5 hover:scale-[1.02] active:scale-95 transition"
        >
          <img
            src={dashboardMascot}
            alt={prefs.companionName}
            className="h-8 w-8 object-contain drop-shadow-xs"
          />
          <div className="text-left leading-tight">
            <p className="text-[10px] font-semibold text-muted-foreground">
              {prefs.companionName}
            </p>
            <p className="text-xs font-bold text-foreground">
              {completedSelectedCount}/{trackers.length} done
            </p>
          </div>
        </Link>
      </div>

      {/* 7-Day Pastel Calendar Strip */}
      <section aria-label="Weekly date picker">
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((day, idx) => {
            const ds = format(day, "yyyy-MM-dd");
            const active = isSameDay(day, selectedDate);
            const future = isAfter(day, today);
            const bar = weeklyBars[idx];
            const allDone =
              trackers.length > 0 &&
              bar &&
              bar.completedHabits >= trackers.length;
            const someDone = bar && bar.completedHabits > 0;

            return (
              <motion.button
                key={ds}
                type="button"
                disabled={future}
                whileTap={{ scale: 0.92 }}
                onClick={() => setSelectedDate(day)}
                aria-label={format(day, "EEEE, MMMM d")}
                aria-pressed={active}
                className={cn(
                  "flex flex-col items-center justify-between rounded-[18px] py-2.5 px-1 transition-all duration-200",
                  DAY_PILL_COLORS[idx],
                  active
                    ? "ring-2 ring-[#111518] dark:ring-[#E2D6FA] shadow-sm -translate-y-0.5"
                    : "opacity-85 hover:opacity-100",
                  future && "opacity-40 cursor-not-allowed",
                )}
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                  {format(day, "EEE")}
                </span>
                <div className="my-1 flex h-4 items-center justify-center">
                  {allDone ? (
                    <span className="text-xs" aria-label="All habits completed">
                      😊
                    </span>
                  ) : someDone ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#111518] dark:bg-[#E2D6FA]" />
                  ) : (
                    <span className="h-1 w-1 rounded-full bg-black/15 dark:bg-white/20" />
                  )}
                </div>
                <span
                  className={cn(
                    "text-xs font-bold",
                    active
                      ? "text-[#111518] dark:text-white"
                      : "text-zinc-700 dark:text-zinc-200",
                  )}
                >
                  {format(day, "d")}
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Hero Weekly Habit Tracker Card (Lavender Bento + Animated Bars) */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_GENTLE}
        aria-label="Weekly habit activity"
        className="rounded-[28px] bg-[#E2D6FA] dark:bg-[#2A223D] p-5 shadow-xs"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 fill-[#111518] text-[#111518] dark:fill-[#E2D6FA] dark:text-[#E2D6FA]" />
            <span className="text-[15px] font-bold text-[#111518] dark:text-white">
              Habit Tracker
            </span>
          </div>
          <Link
            href="/stats"
            aria-label="Open full habit statistics"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.06] dark:bg-white/10 text-[#111518] dark:text-white hover:bg-black/10 transition active:scale-95"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-7 gap-2.5 items-end h-[132px] pt-2">
          {weeklyBars.map((bar, i) => {
            const active = isSameDay(bar.day, selectedDate);
            const future = isAfter(bar.day, today);
            const heightPct = Math.max(36, Math.round(bar.ratio * 100));

            return (
              <button
                key={bar.dateStr}
                type="button"
                disabled={future}
                onClick={() => setSelectedDate(bar.day)}
                aria-label={`${bar.label}: ${bar.completedHabits} of ${trackers.length} completed`}
                className="flex flex-col items-center gap-2 h-full justify-end group disabled:cursor-not-allowed"
              >
                <div className="w-full flex-1 flex items-end justify-center">
                  <motion.div
                    initial={{ height: "18%" }}
                    animate={{ height: `${heightPct}%` }}
                    transition={{ ...SPRING_GENTLE, delay: i * 0.04 }}
                    className={cn(
                      "w-full max-w-[38px] rounded-full",
                      active
                        ? "bg-[#111518] dark:bg-[#E2D6FA] shadow-md"
                        : "hatch-bar bg-white/35 dark:bg-white/10 border border-black/[0.08] dark:border-white/[0.12]",
                      future && "opacity-35",
                    )}
                  />
                </div>
                <span
                  className={cn(
                    "text-[11px] font-medium",
                    active
                      ? "font-bold text-[#111518] dark:text-white"
                      : "text-zinc-700/80 dark:text-zinc-300/80",
                  )}
                >
                  {bar.label}
                </span>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Habits Bento Grid Header + Liquid Glass Filter */}
      <section aria-label="Your habits" className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-foreground">
            Your Habits
          </h2>

          <div className="liquid-glass flex items-center gap-1 rounded-full p-1">
            {(["all", "pending", "done"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={cn(
                  "relative rounded-full px-2.5 py-1 text-[11px] font-bold capitalize transition-colors",
                  filter === tab
                    ? "text-white dark:text-[#111518]"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {filter === tab && (
                  <motion.span
                    layoutId="dashboard-filter-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-full bg-[#111518] dark:bg-[#E2D6FA]"
                  />
                )}
                <span className="relative z-10">{tab}</span>
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-[164px] rounded-[26px] bg-muted/60 animate-pulse"
              />
            ))}
          </div>
        ) : trackers.length === 0 ? (
          <div className="liquid-glass rounded-[28px] p-7 text-center space-y-4">
            <img
              src="/mascot.png"
              alt={prefs.companionName}
              className="mx-auto h-24 w-24 object-contain drop-shadow-md"
            />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">
                Start your first habit
              </h3>
              <p className="text-xs text-muted-foreground max-w-[260px] mx-auto">
                Build small daily rituals with {prefs.companionName} or pick
                from curated templates.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] px-4 py-2.5 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" />
                New Habit
              </button>
              <Link
                href="/trackers"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E2D6FA]/60 dark:bg-white/10 px-4 py-2.5 text-xs font-bold text-foreground"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Templates
              </Link>
            </div>
          </div>
        ) : filteredTrackers.length === 0 ? (
          <div className="liquid-glass rounded-[24px] p-6 text-center text-sm text-muted-foreground">
            {filter === "pending"
              ? "All habits completed for this day! 🎉"
              : "No habits marked done yet for this day."}
          </div>
        ) : (
          <MotionStagger className="grid grid-cols-2 gap-3">
            {filteredTrackers.map((tracker, idx) => {
              const theme = getTrackerPastelTheme(tracker, idx);
              const emoji = getTrackerEmoji(tracker);
              const goal = Math.max(1, tracker.goalCount ?? 1);
              const count = getCountForDate(tracker.id, selectedDateStr);
              const isDone = count >= goal;
              const streak = streakMap.get(tracker.id) ?? 0;

              return (
                <MotionItem key={tracker.id}>
                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={SPRING_SNAPPY}
                    className={cn(
                      "relative flex flex-col justify-between rounded-[26px] p-4 min-h-[164px] transition-shadow",
                      theme.cardBg,
                      isDone &&
                        "ring-2 ring-[#111518]/80 dark:ring-[#E2D6FA]/80 shadow-sm",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "flex h-9 w-9 items-center justify-center rounded-2xl text-lg",
                            theme.badgeBg,
                          )}
                        >
                          {emoji}
                        </span>
                        {streak > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-white/75 dark:bg-black/25 px-2 py-0.5 text-[10px] font-bold text-[#111518] dark:text-white">
                            <Flame className="h-2.5 w-2.5 text-orange-500 fill-orange-500" />
                            {streak}d
                          </span>
                        )}
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={`Options for ${tracker.title}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="rounded-2xl"
                        >
                          <DropdownMenuItem asChild>
                            <Link href={`/trackers/${tracker.id}`}>
                              <ArrowUpRight className="mr-2 h-4 w-4" />
                              View Heatmap
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setEditingTracker(tracker)}
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit Habit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => setDeletingTracker(tracker)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <Link
                      href={`/trackers/${tracker.id}`}
                      className="my-2.5 block group"
                    >
                      <h3 className="text-[15px] font-bold leading-snug text-[#111518] dark:text-white line-clamp-2 group-hover:underline">
                        {tracker.title}
                      </h3>
                    </Link>

                    <div className="flex items-end justify-between gap-2 pt-1">
                      <div className="min-w-0">
                        {tracker.reminderTime ? (
                          <>
                            <p className="text-[10px] font-medium text-zinc-600 dark:text-zinc-400 flex items-center gap-1">
                              <Clock className="h-2.5 w-2.5" />
                              Time
                            </p>
                            <p className="text-xs font-bold text-[#111518] dark:text-white truncate">
                              {formatReminderTime(tracker.reminderTime)}
                            </p>
                          </>
                        ) : goal > 1 ? (
                          <>
                            <p className="text-[10px] font-medium text-zinc-600 dark:text-zinc-400">
                              Progress
                            </p>
                            <p className="text-xs font-bold text-[#111518] dark:text-white">
                              {count}/{goal} {tracker.unit || ""}
                            </p>
                          </>
                        ) : (
                          <p className="text-[11px] font-semibold text-zinc-700/80 dark:text-zinc-300">
                            {isDone ? "Completed" : "Tap to check"}
                          </p>
                        )}
                      </div>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.85 }}
                        animate={{ scale: isDone ? 1.04 : 1 }}
                        transition={SPRING_BOUNCY}
                        onClick={() =>
                          toggleEntryForDate(tracker, selectedDate)
                        }
                        aria-label={
                          isDone
                            ? `Uncheck ${tracker.title}`
                            : `Check in ${tracker.title}`
                        }
                        aria-pressed={isDone}
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors",
                          isDone
                            ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] shadow-md"
                            : "bg-white/85 dark:bg-white/10 text-[#111518] dark:text-white hover:bg-white",
                        )}
                      >
                        {isDone ? (
                          <Check className="h-5 w-5" strokeWidth={2.6} />
                        ) : goal > 1 && count > 0 ? (
                          <span className="text-xs font-bold">{count}</span>
                        ) : (
                          <Plus className="h-4 w-4" strokeWidth={2.4} />
                        )}
                      </motion.button>
                    </div>
                  </motion.div>
                </MotionItem>
              );
            })}
          </MotionStagger>
        )}
      </section>

      <TrackerForm
        open={createOpen || !!editingTracker}
        onOpenChange={(open) => {
          if (!open) {
            setCreateOpen(false);
            setEditingTracker(null);
          }
        }}
        initialTracker={editingTracker}
        onSubmit={handleSaveTracker}
      />

      <AlertDialog
        open={!!deletingTracker}
        onOpenChange={(open) => !open && setDeletingTracker(null)}
      >
        <AlertDialogContent className="rounded-[28px]">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete &ldquo;{deletingTracker?.title}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove this habit and all of its logged
              history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-destructive text-white hover:bg-destructive/90"
              onClick={async () => {
                if (deletingTracker) {
                  await deleteTracker(deletingTracker.id);
                  setDeletingTracker(null);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MotionPage>
  );
}
