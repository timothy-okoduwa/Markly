// app/(protected)/trackers/[id]/page.tsx
"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { TrackerService } from "@/services/tracker.service";
import { useEntries } from "@/hooks/use-entries";
import { useStats } from "@/hooks/use-stats";
import { useTrackers } from "@/hooks/use-trackers";
import { TrackerForm } from "@/components/trackers/tracker-form";
import { Tracker, TrackerInput } from "@/lib/types";
import {
  getTrackerPastelTheme,
  getTrackerEmoji,
  formatReminderTime,
} from "@/lib/constants";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  subMonths,
  addMonths,
  isSameDay,
  isAfter,
  startOfDay,
} from "date-fns";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Flame,
  Trophy,
  Calendar as CalendarIcon,
  CheckCircle2,
  Pencil,
  Trash2,
  Clock,
  Minus,
  Plus,
  Check,
} from "lucide-react";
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
import { cn } from "@/lib/utils";

const WEEKDAY_HEADERS = [
  { key: "sun", label: "S" },
  { key: "mon", label: "M" },
  { key: "tue", label: "T" },
  { key: "wed", label: "W" },
  { key: "thu", label: "T" },
  { key: "fri", label: "F" },
  { key: "sat", label: "S" },
];

export default function TrackerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const trackerId = params.id as string;

  const { updateTracker, deleteTracker } = useTrackers();
  const { entries, loading: entriesLoading, addEntry, removeEntry } =
    useEntries(trackerId);
  const stats = useStats(entries);

  const [tracker, setTracker] = useState<Tracker | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Multi-completion modal state
  const [countModalDate, setCountModalDate] = useState<Date | null>(null);
  const [targetCount, setTargetCount] = useState(1);
  const [savingCount, setSavingCount] = useState(false);

  useEffect(() => {
    let active = true;
    TrackerService.getTracker(trackerId)
      .then((data) => {
        if (active) {
          setTracker(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [trackerId]);

  const today = useMemo(() => startOfDay(new Date()), []);
  const todayStr = format(today, "yyyy-MM-dd");

  const entriesByDate = useMemo(() => {
    const map = new Map<string, typeof entries>();
    entries.forEach((e) => {
      const list = map.get(e.date) || [];
      list.push(e);
      map.set(e.date, list);
    });
    return map;
  }, [entries]);

  const monthDays = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const leadingBlanks = getDay(startOfMonth(currentMonth));

  const handleDayClick = async (day: Date) => {
    if (isAfter(day, today)) return;
    const ds = format(day, "yyyy-MM-dd");
    const existing = entriesByDate.get(ds) || [];
    if (existing.length === 0) {
      await addEntry(day);
    } else {
      setCountModalDate(day);
      setTargetCount(existing.length);
    }
  };

  const handleSaveCount = async () => {
    if (!countModalDate) return;
    setSavingCount(true);
    try {
      const ds = format(countModalDate, "yyyy-MM-dd");
      const existing = entriesByDate.get(ds) || [];
      const diff = targetCount - existing.length;
      if (diff > 0) {
        for (let i = 0; i < diff; i++) {
          await addEntry(countModalDate);
        }
      } else if (diff < 0) {
        const toRemove = existing.slice(0, Math.abs(diff));
        for (const e of toRemove) {
          await removeEntry(e.id);
        }
      }
      setCountModalDate(null);
    } finally {
      setSavingCount(false);
    }
  };

  const handleEditSubmit = async (input: TrackerInput) => {
    await updateTracker(trackerId, input);
    const refreshed = await TrackerService.getTracker(trackerId);
    setTracker(refreshed);
  };

  const handleDelete = async () => {
    await deleteTracker(trackerId);
    router.push("/dashboard");
  };

  if (loading) {
    return (
      <div className="space-y-4 pt-2">
        <div className="h-10 w-full rounded-full bg-muted/60 animate-pulse" />
        <div className="h-36 rounded-[28px] bg-muted/60 animate-pulse" />
        <div className="h-64 rounded-[28px] bg-muted/60 animate-pulse" />
      </div>
    );
  }

  if (!tracker) {
    return (
      <div className="rounded-[28px] bg-white dark:bg-[#1C1B26] p-8 text-center space-y-4 mt-8">
        <p className="text-base font-semibold">Habit not found</p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-full bg-[#111518] dark:bg-[#E2D6FA] px-5 py-2.5 text-xs font-semibold text-white dark:text-[#111518]"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const theme = getTrackerPastelTheme(tracker);
  const emoji = getTrackerEmoji(tracker);
  const todayCount = entriesByDate.get(todayStr)?.length ?? 0;

  return (
    <div className="space-y-5 pb-4">
      {/* Top Bar */}
      <header className="flex items-center justify-between pt-1">
        <Link
          href="/dashboard"
          aria-label="Back to Home"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-[#1C1B26] shadow-sm border border-black/[0.04] dark:border-white/[0.07]"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
        </Link>

        <span className="text-sm font-semibold text-muted-foreground">
          Habit Details
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            aria-label="Edit habit"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-[#1C1B26] shadow-sm border border-black/[0.04] dark:border-white/[0.07]"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            aria-label="Delete habit"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-[#1C1B26] text-destructive shadow-sm border border-black/[0.04] dark:border-white/[0.07]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Hero Pastel Card */}
      <section className={cn("rounded-[28px] p-5 space-y-4", theme.cardBg)}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <span
              className={cn(
                "flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] text-2xl",
                theme.badgeBg,
              )}
            >
              {emoji}
            </span>
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-[#111518] dark:text-white leading-snug">
                {tracker.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/75 dark:bg-black/25 px-2.5 py-0.5 text-xs font-semibold text-[#111518] dark:text-white">
                  <Flame className="h-3 w-3 text-orange-500 fill-orange-500" />
                  {stats.currentStreak} day streak
                </span>
                {tracker.reminderTime && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/75 dark:bg-black/25 px-2.5 py-0.5 text-xs font-medium text-[#111518] dark:text-white">
                    <Clock className="h-3 w-3" />
                    {formatReminderTime(tracker.reminderTime)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleDayClick(today)}
          className={cn(
            "w-full flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold transition active:scale-[0.98]",
            todayCount > 0
              ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
              : "bg-white/90 text-[#111518] dark:bg-white/15 dark:text-white hover:bg-white",
          )}
        >
          {todayCount > 0 ? (
            <>
              <Check className="h-4 w-4" />
              Logged Today ({todayCount}×) — Tap to adjust
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Log Today&apos;s Check-in
            </>
          )}
        </button>
      </section>

      {/* 2x2 Equal-Height Stat Cards */}
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-[24px] bg-white dark:bg-[#1C1B26] p-4 border border-black/[0.04] dark:border-white/[0.06] flex flex-col justify-between min-h-[104px]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              This Month
            </span>
            <CalendarIcon className="h-4 w-4 text-muted-foreground shrink-0" />
          </div>
          <p className="text-2xl font-bold tracking-tight mt-2">
            {stats.monthlyCount}
          </p>
        </div>

        <div className="rounded-[24px] bg-white dark:bg-[#1C1B26] p-4 border border-black/[0.04] dark:border-white/[0.06] flex flex-col justify-between min-h-[104px]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Current Streak
            </span>
            <Flame className="h-4 w-4 text-orange-500 shrink-0" />
          </div>
          <p className="text-2xl font-bold tracking-tight mt-2">
            {stats.currentStreak}
            <span className="text-xs font-medium text-muted-foreground ml-1">
              days
            </span>
          </p>
        </div>

        <div className="rounded-[24px] bg-white dark:bg-[#1C1B26] p-4 border border-black/[0.04] dark:border-white/[0.06] flex flex-col justify-between min-h-[104px]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Best Streak
            </span>
            <Trophy className="h-4 w-4 text-amber-500 shrink-0" />
          </div>
          <p className="text-2xl font-bold tracking-tight mt-2">
            {stats.longestStreak}
            <span className="text-xs font-medium text-muted-foreground ml-1">
              days
            </span>
          </p>
        </div>

        <div className="rounded-[24px] bg-white dark:bg-[#1C1B26] p-4 border border-black/[0.04] dark:border-white/[0.06] flex flex-col justify-between min-h-[104px]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Total Logged
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
          </div>
          <p className="text-2xl font-bold tracking-tight mt-2">
            {stats.totalDays}
          </p>
        </div>
      </section>

      {/* Monthly Heatmap Calendar */}
      <section className="rounded-[28px] bg-white dark:bg-[#1C1B26] p-5 border border-black/[0.04] dark:border-white/[0.06] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight">
            {format(currentMonth, "MMMM yyyy")}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              aria-label="Previous month"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-muted/70 hover:bg-muted transition"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              aria-label="Next month"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-muted/70 hover:bg-muted transition"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAY_HEADERS.map((d) => (
            <span
              key={d.key}
              className="text-[11px] font-semibold text-muted-foreground py-1"
            >
              {d.label}
            </span>
          ))}
        </div>

        {/* Days Grid */}
        {entriesLoading ? (
          <div className="h-48 rounded-2xl bg-muted/40 animate-pulse" />
        ) : (
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} />
            ))}
            {monthDays.map((day) => {
              const ds = format(day, "yyyy-MM-dd");
              const count = entriesByDate.get(ds)?.length ?? 0;
              const future = isAfter(day, today);
              const isTodayDate = isSameDay(day, today);

              return (
                <button
                  key={ds}
                  type="button"
                  disabled={future}
                  onClick={() => handleDayClick(day)}
                  aria-label={`${format(day, "MMMM d, yyyy")}: ${count} completions`}
                  className={cn(
                    "relative aspect-square rounded-2xl flex flex-col items-center justify-center text-xs font-semibold transition active:scale-90",
                    count > 0
                      ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] shadow-xs"
                      : "bg-muted/45 text-foreground hover:bg-muted",
                    isTodayDate &&
                      count === 0 &&
                      "ring-2 ring-[#111518] dark:ring-[#E2D6FA]",
                    future && "opacity-30 cursor-not-allowed",
                  )}
                >
                  <span>{format(day, "d")}</span>
                  {count > 1 && (
                    <span className="text-[9px] font-bold opacity-80 leading-none">
                      ×{count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <p className="text-[11px] text-muted-foreground text-center pt-1">
          Tap any day to log a check-in, or tap a completed day to adjust count.
        </p>
      </section>

      {/* Multi-Count Stepper Modal */}
      {countModalDate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Adjust completions"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          onClick={() => setCountModalDate(null)}
        >
          <div
            className="w-full max-w-xs rounded-[28px] bg-white dark:bg-[#1C1B26] p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold">
                {format(countModalDate, "MMMM d, yyyy")}
              </h3>
              <p className="text-xs text-muted-foreground">
                How many times did you complete this habit?
              </p>
            </div>

            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                aria-label="Decrease count"
                onClick={() => setTargetCount((c) => Math.max(0, c - 1))}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-foreground active:scale-95 transition"
              >
                <Minus className="h-5 w-5" />
              </button>
              <span className="text-4xl font-bold w-12 text-center">
                {targetCount}
              </span>
              <button
                type="button"
                aria-label="Increase count"
                onClick={() => setTargetCount((c) => Math.min(50, c + 1))}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-foreground active:scale-95 transition"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCountModalDate(null)}
                className="flex-1 rounded-full py-2.5 text-xs font-semibold bg-muted text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingCount}
                onClick={handleSaveCount}
                className="flex-1 rounded-full py-2.5 text-xs font-semibold bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
              >
                {savingCount ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      <TrackerForm
        open={editOpen}
        onOpenChange={setEditOpen}
        initialTracker={tracker}
        onSubmit={handleEditSubmit}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="rounded-[28px]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &ldquo;{tracker.title}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes this habit and all logged entries.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="rounded-full bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
