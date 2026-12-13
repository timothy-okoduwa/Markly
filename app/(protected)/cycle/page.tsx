// app/(protected)/cycle/page.tsx
"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useCycle } from "@/hooks/use-cycle";
import {
  getDayCycleStatus,
  SYMPTOM_OPTIONS,
  MOOD_OPTIONS,
  FlowIntensity,
} from "@/lib/cycle-engine";
import {
  MotionPage,
  SPRING_GENTLE,
  SPRING_SNAPPY,
} from "@/components/motion/primitives";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
  isSameDay,
  startOfDay,
} from "date-fns";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Sparkles,
  Heart,
  SlidersHorizontal,
  Info,
  Check,
  Calendar as CalendarIcon,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  CustomDatePicker,
  CustomSelect,
} from "@/components/ui/custom-pickers";
import { useUserPrefs } from "@/hooks/use-user-prefs";
import { cn } from "@/lib/utils";

const CYCLE_LEN_OPTIONS = Array.from({ length: 25 }, (_, i) => ({
  value: 21 + i,
  label: `${21 + i} days`,
}));

const PERIOD_LEN_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 9].map((d) => ({
  value: d,
  label: `${d} days`,
}));

const FLOW_OPTIONS: { id: FlowIntensity; label: string; drops: number }[] = [
  { id: "none", label: "None", drops: 0 },
  { id: "spotting", label: "Spotting", drops: 1 },
  { id: "light", label: "Light", drops: 2 },
  { id: "medium", label: "Medium", drops: 3 },
  { id: "heavy", label: "Heavy", drops: 4 },
];

const WEEKDAYS = [
  { key: "sun", label: "S" },
  { key: "mon", label: "M" },
  { key: "tue", label: "T" },
  { key: "wed", label: "W" },
  { key: "thu", label: "T" },
  { key: "fri", label: "F" },
  { key: "sat", label: "S" },
];

export default function CycleTrackerPage() {
  const {
    profile,
    dailyLogsMap,
    snapshot,
    loading,
    updateSettings,
    logPeriodStart,
    saveDailyLog,
  } = useCycle();
  const { prefs } = useUserPrefs();

  const today = useMemo(() => startOfDay(new Date()), []);
  const todayStr = format(today, "yyyy-MM-dd");

  const [currentMonth, setCurrentMonth] = useState<Date>(today);
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Daily logger form state synced with selectedDate
  const selectedStr = format(selectedDate, "yyyy-MM-dd");
  const existingLog = dailyLogsMap.get(selectedStr);

  const [flow, setFlow] = useState<FlowIntensity>("none");
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [mood, setMood] = useState<string | undefined>(undefined);
  const [savingLog, setSavingLog] = useState(false);

  // Settings form state
  const [cycleLenInput, setCycleLenInput] = useState(28);
  const [periodLenInput, setPeriodLenInput] = useState(5);
  const [lastStartInput, setLastStartInput] = useState(todayStr);
  const [remBefore, setRemBefore] = useState(true);

  useEffect(() => {
    setFlow(existingLog?.flow || "none");
    setSymptoms(existingLog?.symptoms || []);
    setMood(existingLog?.mood);
  }, [selectedStr, existingLog]);

  useEffect(() => {
    if (profile) {
      setCycleLenInput(profile.averageCycleLength || 28);
      setPeriodLenInput(profile.averagePeriodLength || 5);
      setLastStartInput(profile.lastPeriodStart || todayStr);
      setRemBefore(profile.reminderBeforePeriod ?? true);
    }
  }, [profile, todayStr]);

  const monthDays = useMemo(() => {
    return eachDayOfInterval({
      start: startOfMonth(currentMonth),
      end: endOfMonth(currentMonth),
    });
  }, [currentMonth]);

  const leadingBlanks = getDay(startOfMonth(currentMonth));

  const toggleSymptom = (s: string) => {
    setSymptoms((prev) =>
      prev.includes(s) ? prev.filter((item) => item !== s) : [...prev, s],
    );
  };

  const handleSaveDailyLog = async () => {
    setSavingLog(true);
    try {
      await saveDailyLog(selectedStr, { flow, symptoms, mood });
    } finally {
      setSavingLog(false);
    }
  };

  if (loading || !profile || !snapshot) {
    return (
      <div className="space-y-4 pt-2">
        <div className="h-10 rounded-full bg-muted/60 animate-pulse" />
        <div className="h-56 rounded-[30px] bg-muted/60 animate-pulse" />
        <div className="h-64 rounded-[28px] bg-muted/60 animate-pulse" />
      </div>
    );
  }

  const ringRadius = 62;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const cycleProgress = Math.min(1, snapshot.cycleDay / snapshot.cycleLength);
  const ringOffset = ringCircumference * (1 - cycleProgress);

  return (
    <MotionPage className="space-y-5 pb-4">
      {/* Top Bar */}
      <header className="flex items-center justify-between pt-1">
        <Link
          href="/dashboard"
          aria-label="Back to Home"
          className="liquid-glass-button flex h-10 w-10 items-center justify-center rounded-full text-foreground active:scale-95 transition"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
        </Link>

        <h1 className="text-[17px] font-bold tracking-tight text-foreground">
          Cycle &amp; Period
        </h1>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Cycle settings"
          className="liquid-glass-button flex h-10 w-10 items-center justify-center rounded-full text-foreground active:scale-95 transition"
        >
          <SlidersHorizontal className="h-[18px] w-[18px]" />
        </button>
      </header>

      {/* Hero Cycle Dial Card */}
      <section
        className={cn(
          "relative overflow-hidden rounded-[30px] p-5 space-y-5 shadow-xs",
          snapshot.phase.cardBg,
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold shadow-xs",
              snapshot.phase.badgeColor,
            )}
          >
            <Sparkles className="h-3 w-3" />
            {snapshot.phase.name}
          </span>
          <span className="rounded-full bg-white/75 dark:bg-black/25 px-2.5 py-1 text-[11px] font-semibold text-[#111518] dark:text-white">
            {snapshot.regularityLabel}
          </span>
        </div>

        {/* Animated Cycle Progress Ring + Key Predictions */}
        <div className="flex items-center justify-between gap-4">
          <div className="relative h-[144px] w-[144px] shrink-0 flex items-center justify-center">
            <svg
              className="h-full w-full -rotate-90"
              viewBox="0 0 144 144"
              aria-label={`Cycle Day ${snapshot.cycleDay} of ${snapshot.cycleLength}`}
            >
              <circle
                cx="72"
                cy="72"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                className="text-white/60 dark:text-white/10"
                strokeWidth="12"
              />
              <motion.circle
                cx="72"
                cy="72"
                r={ringRadius}
                fill="none"
                stroke={snapshot.phase.accentHex}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                initial={{ strokeDashoffset: ringCircumference }}
                animate={{ strokeDashoffset: ringOffset }}
                transition={{ duration: 0.9, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Cycle Day
              </span>
              <span className="text-3xl font-bold text-[#111518] dark:text-white leading-none my-0.5">
                {snapshot.cycleDay}
              </span>
              <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                of {snapshot.cycleLength}
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-2.5 min-w-0">
            <div className="rounded-2xl bg-white/75 dark:bg-black/25 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                Next Period
              </p>
              <p className="text-base font-bold text-[#111518] dark:text-white">
                {snapshot.isPeriodDay
                  ? `Period Day ${snapshot.cycleDay}`
                  : `In ${snapshot.daysUntilNextPeriod} days`}
              </p>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300">
                Est. {format(snapshot.nextPeriodDate, "MMM d, yyyy")}
              </p>
            </div>

            <div className="rounded-2xl bg-white/75 dark:bg-black/25 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                Fertility Chance
              </p>
              <p className="text-xs font-bold text-[#111518] dark:text-white">
                {snapshot.fertilityLevel}
              </p>
              <p className="text-[10px] text-zinc-600 dark:text-zinc-300">
                Ovulation ~Day {snapshot.ovulationDay}
              </p>
            </div>
          </div>
        </div>

        {/* One-Tap Log Period CTA */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => logPeriodStart(todayStr)}
          className="w-full flex items-center justify-center gap-2 rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] py-3.5 text-sm font-bold shadow-md"
        >
          <Droplets className="h-4 w-4" />
          Log Period Started Today
        </motion.button>
      </section>

      {/* Clinical Physiology & Phase Guidance Card */}
      <section className="rounded-[26px] bg-white dark:bg-[#1C1B26] p-5 border border-black/[0.04] dark:border-white/[0.06] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
            <h2 className="text-sm font-bold text-foreground">
              What&apos;s Happening Today
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-muted-foreground">
            {snapshot.phase.shortLabel}
          </span>
        </div>

        <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
          {snapshot.phase.hormones}
        </p>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {snapshot.phase.biology}
        </p>

        <div className="rounded-2xl bg-[#EFE9DB] dark:bg-[#2E2A20] p-3.5 text-xs text-[#111518] dark:text-zinc-200">
          <p className="font-bold mb-0.5">Phase-Synced Habit Tip</p>
          <p className="opacity-90 leading-relaxed">
            {snapshot.phase.habitGuidance}
          </p>
        </div>
      </section>

      {/* Interactive Cycle Calendar */}
      <section className="rounded-[28px] bg-white dark:bg-[#1C1B26] p-4 border border-black/[0.04] dark:border-white/[0.06] space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-foreground">
            {format(currentMonth, "MMMM yyyy")}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              aria-label="Previous month"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-muted/70 text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              aria-label="Next month"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-muted/70 text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((w) => (
            <span
              key={w.key}
              className="text-[11px] font-semibold text-muted-foreground py-1"
            >
              {w.label}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: leadingBlanks }).map((_, i) => (
            <div key={`b-${i}`} />
          ))}
          {monthDays.map((day) => {
            const ds = format(day, "yyyy-MM-dd");
            const status = getDayCycleStatus(day, profile, dailyLogsMap);
            const selected = isSameDay(day, selectedDate);
            const isTodayDate = isSameDay(day, today);

            return (
              <button
                key={ds}
                type="button"
                onClick={() => setSelectedDate(day)}
                aria-label={`${format(day, "MMMM d, yyyy")}: ${status}`}
                className={cn(
                  "relative aspect-square rounded-2xl flex flex-col items-center justify-center text-xs font-semibold transition active:scale-90",
                  status === "logged-period" &&
                    "bg-rose-500 text-white shadow-xs",
                  status === "predicted-period" &&
                    "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 border border-dashed border-rose-400",
                  status === "ovulation" &&
                    "bg-teal-600 text-white shadow-xs",
                  status === "fertile" &&
                    "bg-[#D8EAE8] dark:bg-[#1C2F2E] text-teal-900 dark:text-teal-200",
                  status === "normal" &&
                    "bg-muted/40 text-foreground hover:bg-muted",
                  selected &&
                    "ring-2 ring-[#111518] dark:ring-[#E2D6FA] ring-offset-1 ring-offset-background",
                  isTodayDate && !selected && "underline underline-offset-2",
                )}
              >
                <span>{format(day, "d")}</span>
                {status === "ovulation" && (
                  <span className="text-[8px] leading-none">★</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            Period
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-dashed border-rose-400 bg-rose-100" />
            Predicted
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#4EA8A0]" />
            Fertile
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
            Ovulation ★
          </span>
        </div>
      </section>

      {/* Daily Flow, Symptoms & Mood Logger */}
      <section className="rounded-[28px] bg-white dark:bg-[#1C1B26] p-5 border border-black/[0.04] dark:border-white/[0.06] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Daily Log · {format(selectedDate, "MMM d")}
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Track flow, physical symptoms &amp; mood
            </p>
          </div>
          <CalendarIcon className="h-4 w-4 text-muted-foreground" />
        </div>

        {/* Flow */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-foreground">Flow</p>
          <div className="grid grid-cols-5 gap-1.5">
            {FLOW_OPTIONS.map((f) => {
              const active = flow === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFlow(f.id)}
                  className={cn(
                    "rounded-2xl py-2 px-1 text-[11px] font-semibold transition active:scale-95",
                    active
                      ? "bg-rose-500 text-white shadow-xs"
                      : "bg-muted/60 text-foreground hover:bg-muted",
                  )}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mood */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-foreground">Mood</p>
          <div className="grid grid-cols-3 gap-2">
            {MOOD_OPTIONS.map((m) => {
              const active = mood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMood(active ? undefined : m.id)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-2xl py-2 px-2.5 text-xs font-semibold transition active:scale-95",
                    active
                      ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                      : "bg-muted/60 text-foreground hover:bg-muted",
                  )}
                >
                  <span>{m.emoji}</span>
                  <span>{m.id}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Symptoms */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-foreground">Symptoms</p>
          <div className="flex flex-wrap gap-1.5">
            {SYMPTOM_OPTIONS.map((s) => {
              const active = symptoms.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSymptom(s)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95",
                    active
                      ? "bg-[#E2D6FA] text-[#111518] dark:bg-[#3A2E57] dark:text-white ring-1 ring-[#111518]/30"
                      : "bg-muted/60 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        <motion.button
          type="button"
          disabled={savingLog}
          whileTap={{ scale: 0.97 }}
          onClick={handleSaveDailyLog}
          className="w-full flex items-center justify-center gap-2 rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] py-3 text-xs font-bold shadow-sm disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          {savingLog ? "Saving…" : `Save Log for ${format(selectedDate, "MMM d")}`}
        </motion.button>
      </section>

      {/* Upcoming Cycle Predictions + Clinical Disclaimer */}
      <section className="rounded-[24px] bg-white dark:bg-[#1C1B26] p-4 border border-black/[0.04] dark:border-white/[0.06] space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Upcoming Predictions
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {snapshot.predictedStarts.map((d, i) => (
            <div
              key={i}
              className="rounded-2xl bg-[#EDE0E8]/60 dark:bg-[#32222E] p-2.5 text-center"
            >
              <p className="text-[10px] font-semibold text-muted-foreground">
                Cycle +{i + 1}
              </p>
              <p className="text-xs font-bold text-[#111518] dark:text-white mt-0.5">
                {format(d, "MMM d")}
              </p>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2 pt-1 text-[11px] text-muted-foreground leading-relaxed">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>
            Predictions use the clinical ~14-day luteal phase model and your
            rolling cycle history. They are wellness estimates and not a
            substitute for contraception or medical advice.
          </span>
        </div>
      </section>

      {/* Cycle Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="sm:max-w-[400px] rounded-[28px]">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">
              Cycle Settings
            </DialogTitle>
            <DialogDescription>
              Personalize your average cycle &amp; period duration for sharper
              phase predictions.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-card-foreground">
                Last period started
              </span>
              <CustomDatePicker
                value={lastStartInput}
                onChange={setLastStartInput}
                maxDate={today}
                ariaLabel="Last period started"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-card-foreground">
                Average cycle length
              </span>
              <CustomSelect
                value={cycleLenInput}
                onChange={setCycleLenInput}
                options={CYCLE_LEN_OPTIONS}
                ariaLabel="Average cycle length"
                className="w-32"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-card-foreground">
                Average period duration
              </span>
              <CustomSelect
                value={periodLenInput}
                onChange={setPeriodLenInput}
                options={PERIOD_LEN_OPTIONS}
                ariaLabel="Average period duration"
                className="w-32"
              />
            </div>

            {prefs.heightCm > 0 && prefs.weightKg > 0 && (
              <div className="rounded-2xl bg-muted/60 px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium">
                  Profile body metrics
                </span>
                <span className="font-bold text-card-foreground">
                  {prefs.heightCm} cm · {prefs.weightKg} kg
                </span>
              </div>
            )}

            <div className="flex items-center justify-between rounded-2xl bg-muted/60 p-3">
              <div>
                <p className="text-xs font-bold text-card-foreground">
                  Pre-period reminder
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Notify 2 days before predicted start
                </p>
              </div>
              <Switch checked={remBefore} onCheckedChange={setRemBefore} />
            </div>

            <button
              type="button"
              onClick={async () => {
                await updateSettings({
                  averageCycleLength: cycleLenInput,
                  averagePeriodLength: periodLenInput,
                  lastPeriodStart: lastStartInput,
                  reminderBeforePeriod: remBefore,
                });
                setSettingsOpen(false);
              }}
              className="w-full rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] py-3 text-xs font-bold"
            >
              Save Settings
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </MotionPage>
  );
}
