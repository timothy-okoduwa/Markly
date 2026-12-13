// app/(protected)/calendar/page.tsx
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
  eachDayOfInterval,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
  getDay,
  isSameDay,
  isAfter,
  startOfDay,
} from "date-fns";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Check,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";

const WEEKDAY_COLS = [
  { key: "sun", short: "S" },
  { key: "mon", short: "M" },
  { key: "tue", short: "T" },
  { key: "wed", short: "W" },
  { key: "thu", short: "T" },
  { key: "fri", short: "F" },
  { key: "sat", short: "S" },
];

export default function CalendarPage() {
  const { trackers, loading: trackersLoading } = useTrackers();
  const {
    loading: entriesLoading,
    getCountForDate,
    toggleEntryForDate,
  } = useAllEntries(trackers);

  const today = useMemo(() => startOfDay(new Date()), []);
  const [view, setView] = useState<"month" | "week">("month");
  const [cursor, setCursor] = useState<Date>(today);
  const [selectedDate, setSelectedDate] = useState<Date>(today);

  const selectedDateStr = format(selectedDate, "yyyy-MM-dd");

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursor, { weekStartsOn: 1 });
    const end = endOfWeek(cursor, { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const monthDays = useMemo(() => {
    return eachDayOfInterval({
      start: startOfMonth(cursor),
      end: endOfMonth(cursor),
    });
  }, [cursor]);

  const leadingBlanks = getDay(startOfMonth(cursor));

  const handlePrev = () => {
    setCursor((d) => (view === "week" ? subWeeks(d, 1) : subMonths(d, 1)));
  };

  const handleNext = () => {
    setCursor((d) => (view === "week" ? addWeeks(d, 1) : addMonths(d, 1)));
  };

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

        <h1 className="text-[17px] font-bold tracking-tight">Calendar</h1>

        <button
          type="button"
          onClick={() => {
            setCursor(today);
            setSelectedDate(today);
          }}
          className="liquid-glass-button rounded-full px-3.5 py-2 text-xs font-bold text-foreground active:scale-95 transition"
        >
          Today
        </button>
      </header>

      {/* View Toggle + Period Navigation */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-white dark:bg-[#1C1B26] p-1 border border-black/[0.05] dark:border-white/[0.07]">
          {(["month", "week"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition",
                view === mode
                  ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            aria-label={view === "week" ? "Previous week" : "Previous month"}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#1C1B26] border border-black/[0.04] dark:border-white/[0.07]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs font-bold min-w-[104px] text-center">
            {view === "week"
              ? `${format(weekDays[0], "MMM d")} – ${format(weekDays[6], "d")}`
              : format(cursor, "MMMM yyyy")}
          </span>
          <button
            type="button"
            onClick={handleNext}
            aria-label={view === "week" ? "Next week" : "Next month"}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#1C1B26] border border-black/[0.04] dark:border-white/[0.07]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="h-72 rounded-[28px] bg-muted/50 animate-pulse" />
      ) : view === "month" ? (
        <>
          {/* Interactive Month Grid */}
          <section className="rounded-[28px] bg-white dark:bg-[#1C1B26] p-4 border border-black/[0.04] dark:border-white/[0.06] space-y-3">
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAY_COLS.map((col) => (
                <span
                  key={col.key}
                  className="text-[11px] font-semibold text-muted-foreground py-1"
                >
                  {col.short}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: leadingBlanks }).map((_, i) => (
                <div key={`blank-${i}`} />
              ))}
              {monthDays.map((day) => {
                const ds = format(day, "yyyy-MM-dd");
                const isSelected = isSameDay(day, selectedDate);
                const isTodayDate = isSameDay(day, today);
                const future = isAfter(day, today);

                const completedDots = trackers
                  .map((t, idx) => ({
                    id: t.id,
                    done: getCountForDate(t.id, ds) > 0,
                    dot: getTrackerPastelTheme(t, idx).dot,
                  }))
                  .filter((x) => x.done);

                return (
                  <button
                    key={ds}
                    type="button"
                    disabled={future}
                    onClick={() => setSelectedDate(day)}
                    aria-label={`${format(day, "MMMM d, yyyy")}: ${completedDots.length} habits completed`}
                    aria-pressed={isSelected}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-2xl py-2 min-h-[48px] transition active:scale-95",
                      isSelected
                        ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] shadow-sm"
                        : isTodayDate
                          ? "bg-[#E2D6FA]/60 dark:bg-[#2A223D] text-foreground"
                          : "hover:bg-muted/60 text-foreground",
                      future && "opacity-30 cursor-not-allowed",
                    )}
                  >
                    <span className="text-xs font-semibold">
                      {format(day, "d")}
                    </span>
                    <div className="flex items-center justify-center gap-0.5 mt-1 h-2">
                      {completedDots.slice(0, 4).map((d) => (
                        <span
                          key={d.id}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: isSelected ? "currentColor" : d.dot,
                          }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Selected Day Interactive Habit List */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold">
                {format(selectedDate, "EEEE, MMM d")}
              </h2>
              <span className="text-xs text-muted-foreground">
                Tap to toggle check-in
              </span>
            </div>

            {trackers.length === 0 ? (
              <div className="rounded-[24px] bg-white dark:bg-[#1C1B26] p-6 text-center text-xs text-muted-foreground">
                No habits yet. Add one with the + button below.
              </div>
            ) : (
              <div className="space-y-2.5">
                {trackers.map((tracker, idx) => {
                  const theme = getTrackerPastelTheme(tracker, idx);
                  const emoji = getTrackerEmoji(tracker);
                  const goal = Math.max(1, tracker.goalCount ?? 1);
                  const count = getCountForDate(tracker.id, selectedDateStr);
                  const done = count >= goal;

                  return (
                    <div
                      key={tracker.id}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-[22px] p-3.5 transition",
                        theme.cardBg,
                      )}
                    >
                      <Link
                        href={`/trackers/${tracker.id}`}
                        className="flex items-center gap-3 min-w-0 flex-1"
                      >
                        <span
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-lg",
                            theme.badgeBg,
                          )}
                        >
                          {emoji}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#111518] dark:text-white truncate">
                            {tracker.title}
                          </p>
                          <p className="text-[11px] text-zinc-600 dark:text-zinc-300">
                            {done
                              ? "Completed"
                              : count > 0
                                ? `${count}/${goal} logged`
                                : "Not logged"}
                          </p>
                        </div>
                      </Link>

                      <button
                        type="button"
                        onClick={() =>
                          toggleEntryForDate(tracker, selectedDate)
                        }
                        aria-label={
                          done
                            ? `Uncheck ${tracker.title}`
                            : `Check in ${tracker.title}`
                        }
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition active:scale-90",
                          done
                            ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                            : "bg-white/85 dark:bg-white/10 text-[#111518] dark:text-white",
                        )}
                      >
                        {done ? (
                          <Check className="h-4 w-4" strokeWidth={2.5} />
                        ) : (
                          <Plus className="h-4 w-4" strokeWidth={2.2} />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : (
        /* Clean Mobile-Safe Interactive Week View (Zero Overlap) */
        <section className="space-y-3">
          {trackers.length === 0 ? (
            <div className="rounded-[24px] bg-white dark:bg-[#1C1B26] p-6 text-center text-xs text-muted-foreground">
              No habits yet.
            </div>
          ) : (
            trackers.map((tracker, idx) => {
              const theme = getTrackerPastelTheme(tracker, idx);
              const emoji = getTrackerEmoji(tracker);
              const goal = Math.max(1, tracker.goalCount ?? 1);

              return (
                <div
                  key={tracker.id}
                  className={cn("rounded-[24px] p-4 space-y-3", theme.cardBg)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/trackers/${tracker.id}`}
                      className="flex items-center gap-2.5 min-w-0"
                    >
                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-base",
                          theme.badgeBg,
                        )}
                      >
                        {emoji}
                      </span>
                      <span className="text-sm font-semibold text-[#111518] dark:text-white truncate">
                        {tracker.title}
                      </span>
                    </Link>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {weekDays.map((day) => {
                      const ds = format(day, "yyyy-MM-dd");
                      const future = isAfter(day, today);
                      const count = getCountForDate(tracker.id, ds);
                      const done = count >= goal;

                      return (
                        <button
                          key={ds}
                          type="button"
                          disabled={future}
                          onClick={() => toggleEntryForDate(tracker, day)}
                          aria-label={`${tracker.title} on ${format(day, "EEEE, MMM d")}`}
                          className={cn(
                            "flex flex-col items-center justify-center rounded-2xl py-2 gap-1 transition active:scale-90",
                            done
                              ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] shadow-xs"
                              : "bg-white/70 dark:bg-black/20 text-[#111518] dark:text-white",
                            future && "opacity-35 cursor-not-allowed",
                          )}
                        >
                          <span className="text-[10px] font-semibold opacity-75">
                            {format(day, "EEEEE")}
                          </span>
                          <span className="text-xs font-bold">
                            {done ? "✓" : format(day, "d")}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}
    </MotionPage>
  );
}
