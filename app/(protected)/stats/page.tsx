// app/(protected)/stats/page.tsx
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useTrackers } from "@/hooks/use-trackers";
import { useAllEntries } from "@/hooks/use-all-entries";
import { getTrackerPastelTheme, getTrackerEmoji } from "@/lib/constants";
import { MotionPage } from "@/components/motion/primitives";
import {
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  eachDayOfInterval,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
  addYears,
  subYears,
  isAfter,
  startOfDay,
  min as minDate,
} from "date-fns";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Flame,
  Trophy,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Period = "week" | "month" | "year" | "all";

export default function StatsPage() {
  const { trackers, loading: trackersLoading } = useTrackers();
  const { allEntries, allTrackerEntries, loading: entriesLoading, globalStats } =
    useAllEntries(trackers);

  const today = useMemo(() => startOfDay(new Date()), []);
  const [period, setPeriod] = useState<Period>("month");
  const [cursor, setCursor] = useState<Date>(today);

  const handlePrev = () => {
    if (period === "week") setCursor((d) => subWeeks(d, 1));
    else if (period === "month") setCursor((d) => subMonths(d, 1));
    else if (period === "year") setCursor((d) => subYears(d, 1));
  };

  const handleNext = () => {
    if (period === "week") setCursor((d) => addWeeks(d, 1));
    else if (period === "month") setCursor((d) => addMonths(d, 1));
    else if (period === "year") setCursor((d) => addYears(d, 1));
  };

  // Compute period bounds, true period completion rate, bar chart data, and per-habit breakdown
  const periodStats = useMemo(() => {
    let start: Date;
    let end: Date;
    let label = "All Time";

    if (period === "week") {
      start = startOfWeek(cursor, { weekStartsOn: 1 });
      end = endOfWeek(cursor, { weekStartsOn: 1 });
      label = `${format(start, "MMM d")} – ${format(end, "MMM d")}`;
    } else if (period === "month") {
      start = startOfMonth(cursor);
      end = endOfMonth(cursor);
      label = format(cursor, "MMMM yyyy");
    } else if (period === "year") {
      start = startOfYear(cursor);
      end = endOfYear(cursor);
      label = format(cursor, "yyyy");
    } else {
      // All time: from earliest entry (or 30 days ago) to today
      const earliestStr =
        allEntries.length > 0
          ? allEntries.reduce(
              (min, e) => (e.date < min ? e.date : min),
              allEntries[0].date,
            )
          : format(today, "yyyy-MM-dd");
      start = new Date(earliestStr + "T00:00:00");
      end = today;
      label = "All Time";
    }

    const startStr = format(start, "yyyy-MM-dd");
    const endStr = format(end, "yyyy-MM-dd");

    const entriesInPeriod = allEntries.filter(
      (e) => e.date >= startStr && e.date <= endStr,
    );

    // Effective elapsed days in period (capped at today so future days don't penalize)
    const effectiveEnd = isAfter(end, today) ? today : end;
    const elapsedDays = isAfter(start, effectiveEnd)
      ? 0
      : eachDayOfInterval({ start, end: effectiveEnd }).length;

    // Unique (trackerId, date) completions in period
    const uniqueHabitDays = new Set(
      entriesInPeriod.map((e) => `${e.trackerId}_${e.date}`),
    ).size;

    const possibleHabitDays = Math.max(1, trackers.length * elapsedDays);
    const completionRate =
      elapsedDays > 0 && trackers.length > 0
        ? Math.min(100, Math.round((uniqueHabitDays / possibleHabitDays) * 100))
        : 0;

    // Chart bars
    let bars: { key: string; label: string; count: number; highlight?: boolean }[] =
      [];

    if (period === "week") {
      const days = eachDayOfInterval({ start, end });
      bars = days.map((d) => {
        const ds = format(d, "yyyy-MM-dd");
        const count = entriesInPeriod.filter((e) => e.date === ds).length;
        return {
          key: ds,
          label: format(d, "EEE"),
          count,
          highlight: ds === format(today, "yyyy-MM-dd"),
        };
      });
    } else if (period === "month") {
      const days = eachDayOfInterval({ start, end });
      // Group into 5 week buckets
      const buckets = [0, 0, 0, 0, 0];
      days.forEach((d) => {
        const weekIdx = Math.min(4, Math.floor((d.getDate() - 1) / 7));
        const ds = format(d, "yyyy-MM-dd");
        buckets[weekIdx] += entriesInPeriod.filter((e) => e.date === ds).length;
      });
      const maxBucket = Math.max(...buckets);
      bars = buckets.map((count, i) => ({
        key: `w-${i + 1}`,
        label: `W${i + 1}`,
        count,
        highlight: count > 0 && count === maxBucket,
      }));
    } else {
      // Year or All: Jan–Dec of selected year (or current year for All)
      const targetYear = period === "year" ? cursor.getFullYear() : today.getFullYear();
      const monthNames = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
      ];
      const counts = monthNames.map((_, mIdx) => {
        const prefix = `${targetYear}-${String(mIdx + 1).padStart(2, "0")}`;
        return allEntries.filter((e) => e.date.startsWith(prefix)).length;
      });
      const maxC = Math.max(...counts);
      bars = monthNames.map((m, i) => ({
        key: `${targetYear}-${m}`,
        label: m.slice(0, 1),
        count: counts[i],
        highlight: counts[i] > 0 && counts[i] === maxC,
      }));
    }

    // Per-habit breakdown
    const perHabit = allTrackerEntries
      .map(({ tracker, entries }, idx) => {
        const habitEntries = entries.filter(
          (e) => e.date >= startStr && e.date <= endStr,
        );
        const uniqueDays = new Set(habitEntries.map((e) => e.date)).size;
        const denom = Math.max(1, elapsedDays);
        const rate =
          elapsedDays > 0
            ? Math.min(100, Math.round((uniqueDays / denom) * 100))
            : 0;
        return {
          tracker,
          theme: getTrackerPastelTheme(tracker, idx),
          emoji: getTrackerEmoji(tracker),
          count: habitEntries.length,
          uniqueDays,
          rate,
        };
      })
      .sort((a, b) => b.rate - a.rate || b.count - a.count);

    return {
      label,
      totalInPeriod: entriesInPeriod.length,
      completionRate,
      bars,
      perHabit,
      effectiveDays: minDate([effectiveEnd, today]) ? elapsedDays : 0,
    };
  }, [period, cursor, allEntries, allTrackerEntries, trackers.length, today]);

  const maxBar = Math.max(1, ...periodStats.bars.map((b) => b.count));
  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (periodStats.completionRate / 100) * ringCircumference;

  const isLoading = trackersLoading && entriesLoading;

  return (
    <MotionPage className="space-y-5 pb-4">
      {/* Top Bar */}
      <header className="flex items-center justify-between pt-1">
        <Link
          href="/dashboard"
          aria-label="Back to Home"
          className="liquid-glass-button flex h-10 w-10 items-center justify-center rounded-full text-foreground"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
        </Link>

        <h1 className="text-[17px] font-semibold tracking-tight">
          Insights &amp; Stats
        </h1>

        <div className="w-10" />
      </header>

      {/* Period Filter Tabs */}
      <div className="grid grid-cols-4 rounded-full bg-white dark:bg-[#1C1B26] p-1 border border-black/[0.05] dark:border-white/[0.07]">
        {(["week", "month", "year", "all"] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPeriod(p)}
            className={cn(
              "rounded-full py-2 text-xs font-semibold capitalize transition",
              period === p
                ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Period Navigator */}
      {period !== "all" && (
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous period"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#1C1B26] border border-black/[0.04] dark:border-white/[0.07]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-bold">{periodStats.label}</span>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next period"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#1C1B26] border border-black/[0.04] dark:border-white/[0.07]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-48 rounded-[28px] bg-muted/50 animate-pulse" />
          <div className="h-44 rounded-[28px] bg-muted/50 animate-pulse" />
        </div>
      ) : (
        <>
          {/* Hero Consistency Ring Card */}
          <section className="rounded-[28px] bg-[#E2D6FA] dark:bg-[#2A223D] p-6 flex items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/70 dark:bg-black/25 px-2.5 py-1 text-[11px] font-semibold text-[#111518] dark:text-white">
                <Sparkles className="h-3 w-3" />
                {periodStats.label}
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-[#111518] dark:text-white pt-1">
                {periodStats.completionRate}% Consistent
              </h2>
              <p className="text-xs text-zinc-700 dark:text-zinc-300">
                {periodStats.totalInPeriod} check-ins logged across{" "}
                {trackers.length} habit{trackers.length === 1 ? "" : "s"}
              </p>
            </div>

            <div className="relative h-[126px] w-[126px] shrink-0 flex items-center justify-center">
              <svg
                className="h-full w-full -rotate-90"
                viewBox="0 0 128 128"
                aria-label={`${periodStats.completionRate}% completion rate`}
              >
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  className="text-white/55 dark:text-white/10"
                  strokeWidth="12"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  className="text-[#111518] dark:text-[#E2D6FA] transition-all duration-500"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-[#111518] dark:text-white">
                  {periodStats.completionRate}%
                </span>
              </div>
            </div>
          </section>

          {/* 2x2 Pastel Summary Grid */}
          <section className="grid grid-cols-2 gap-3">
            <div className="rounded-[24px] bg-[#D8EAE8] dark:bg-[#1C2F2E] p-4 flex flex-col justify-between min-h-[104px]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Current Streak
                </span>
                <Flame className="h-4 w-4 text-orange-500" />
              </div>
              <p className="text-2xl font-bold text-[#111518] dark:text-white mt-2">
                {globalStats.activeStreak}
                <span className="text-xs font-medium opacity-70 ml-1">days</span>
              </p>
            </div>

            <div className="rounded-[24px] bg-[#EFE9DB] dark:bg-[#2E2A20] p-4 flex flex-col justify-between min-h-[104px]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Best Streak
                </span>
                <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              </div>
              <p className="text-2xl font-bold text-[#111518] dark:text-white mt-2">
                {globalStats.longestStreak}
                <span className="text-xs font-medium opacity-70 ml-1">days</span>
              </p>
            </div>

            <div className="rounded-[24px] bg-[#DCEBF8] dark:bg-[#1E2B3A] p-4 flex flex-col justify-between min-h-[104px]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  All-Time Total
                </span>
                <CheckCircle2 className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              </div>
              <p className="text-2xl font-bold text-[#111518] dark:text-white mt-2">
                {globalStats.totalCompleted}
              </p>
            </div>

            <div className="rounded-[24px] bg-[#EDE0E8] dark:bg-[#32222E] p-4 flex flex-col justify-between min-h-[104px]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Today
                </span>
                <Sparkles className="h-4 w-4 text-rose-500" />
              </div>
              <p className="text-2xl font-bold text-[#111518] dark:text-white mt-2">
                {globalStats.completedToday}/{globalStats.totalTrackers}
              </p>
            </div>
          </section>

          {/* Activity Bar Chart (Hatched + Ink-Black Peak) */}
          <section className="rounded-[28px] bg-white dark:bg-[#1C1B26] p-5 border border-black/[0.04] dark:border-white/[0.06] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Activity Rhythm</h2>
              <span className="text-xs text-muted-foreground">
                {periodStats.totalInPeriod} check-ins
              </span>
            </div>

            <div className="flex items-end justify-between gap-1.5 h-[136px] pt-2">
              {periodStats.bars.map((bar) => {
                const pct =
                  bar.count === 0
                    ? 14
                    : Math.max(22, Math.round((bar.count / maxBar) * 100));
                return (
                  <div
                    key={bar.key}
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                  >
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        title={`${bar.label}: ${bar.count}`}
                        className={cn(
                          "w-full max-w-[30px] rounded-full transition-all duration-300",
                          bar.highlight
                            ? "bg-[#111518] dark:bg-[#E2D6FA]"
                            : bar.count > 0
                              ? "hatch-bar bg-[#E2D6FA]/60 dark:bg-[#2A223D] border border-black/[0.06] dark:border-white/10"
                              : "bg-muted/70",
                        )}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-muted-foreground">
                      {bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Per-Habit Consistency Breakdown */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold px-1">Habit Breakdown</h2>
            {periodStats.perHabit.length === 0 ? (
              <div className="rounded-[24px] bg-white dark:bg-[#1C1B26] p-6 text-center text-xs text-muted-foreground">
                Add habits to see per-habit consistency.
              </div>
            ) : (
              <div className="space-y-2.5">
                {periodStats.perHabit.map((item) => (
                  <Link
                    key={item.tracker.id}
                    href={`/trackers/${item.tracker.id}`}
                    className="block rounded-[22px] bg-white dark:bg-[#1C1B26] p-4 border border-black/[0.04] dark:border-white/[0.06] space-y-2.5 hover:shadow-sm transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base",
                            item.theme.cardBg,
                          )}
                        >
                          {item.emoji}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {item.tracker.title}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {item.count} check-in{item.count === 1 ? "" : "s"}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-bold">{item.rate}%</span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${item.rate}%`,
                          backgroundColor: item.theme.dot,
                        }}
                      />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </MotionPage>
  );
}
