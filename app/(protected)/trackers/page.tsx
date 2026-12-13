// app/(protected)/trackers/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useTrackers } from "@/hooks/use-trackers";
import { TrackerForm } from "@/components/trackers/tracker-form";
import {
  HABIT_TEMPLATES,
  PASTEL_THEMES,
  formatReminderTime,
  getTrackerEmoji,
  getTrackerPastelTheme,
} from "@/lib/constants";
import { HabitTemplate, TrackerInput } from "@/lib/types";
import { MotionPage } from "@/components/motion/primitives";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Clock,
  Plus,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function TrackersExplorePage() {
  const { trackers, createTracker } = useTrackers();
  const [createOpen, setCreateOpen] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"explore" | "mine">("explore");

  const existingTitles = new Set(
    trackers.map((t) => t.title.trim().toLowerCase()),
  );

  const featuredTemplates = HABIT_TEMPLATES.filter((t) => t.featured);
  const popularTemplates = HABIT_TEMPLATES.filter((t) => !t.featured);

  const handleAddTemplate = async (tpl: HabitTemplate) => {
    if (existingTitles.has(tpl.title.toLowerCase())) return;
    setAddingId(tpl.id);
    try {
      await createTracker({
        title: tpl.title,
        color: PASTEL_THEMES[tpl.pastelTheme].hex,
        shape: "circle",
        icon: tpl.icon,
        pastelTheme: tpl.pastelTheme,
        category: tpl.category,
        goalCount: tpl.goalCount,
        unit: tpl.unit,
        reminderTime: tpl.reminderTime,
        reminderEnabled: true,
        durationDays: tpl.durationDays,
      });
    } finally {
      setAddingId(null);
    }
  };

  const handleCreateCustom = async (input: TrackerInput) => {
    await createTracker(input);
  };

  return (
    <MotionPage className="space-y-6 pb-4">
      {/* Clean Mobile Top Bar */}
      <header className="flex items-center justify-between pt-1">
        <Link
          href="/dashboard"
          aria-label="Back to Home"
          className="liquid-glass-button flex h-10 w-10 items-center justify-center rounded-full text-foreground active:scale-95 transition"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
        </Link>

        <h1 className="text-[17px] font-semibold tracking-tight">
          Habit Experiments
        </h1>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          aria-label="Create custom habit"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] shadow-sm active:scale-95 transition"
        >
          <Plus className="h-[18px] w-[18px]" />
        </button>
      </header>

      {/* Segmented Switch: Explore vs My Habits */}
      <div className="grid grid-cols-2 rounded-full bg-white dark:bg-[#1C1B26] p-1 border border-black/[0.05] dark:border-white/[0.07]">
        <button
          type="button"
          onClick={() => setActiveTab("explore")}
          className={cn(
            "rounded-full py-2 text-xs font-semibold transition",
            activeTab === "explore"
              ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Explore Templates
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("mine")}
          className={cn(
            "rounded-full py-2 text-xs font-semibold transition",
            activeTab === "mine"
              ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          My Habits ({trackers.length})
        </button>
      </div>

      {activeTab === "explore" ? (
        <>
          {/* Featured Experiments Section */}
          <section className="space-y-3.5">
            <h2 className="text-sm font-semibold text-foreground">
              Featured experiments
            </h2>

            {/* Hero Lavender Banner Card */}
            <div className="relative overflow-hidden rounded-[28px] bg-[#E2D6FA] dark:bg-[#2A223D] p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-3 max-w-[78%]">
                  <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                    Your{" "}
                    <span className="inline-flex items-center rounded-full bg-[#111518] dark:bg-[#E2D6FA] px-2.5 py-0.5 text-[10px] font-semibold text-white dark:text-[#111518] mx-0.5">
                      habits
                    </span>{" "}
                    your rules. Create and follow your own experiments.
                  </p>
                  <h3 className="text-xl font-bold leading-snug tracking-tight text-[#111518] dark:text-white">
                    Personal Habit
                    <br />
                    Experiments!
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  aria-label="Create your own habit experiment"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white dark:bg-white/15 text-[#111518] dark:text-white shadow-sm hover:scale-105 active:scale-95 transition"
                >
                  <ArrowUpRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* 2-Column Featured Challenge Cards (Mint & Warm Sand) */}
            <div className="grid grid-cols-2 gap-3">
              {featuredTemplates.map((tpl) => {
                const theme = PASTEL_THEMES[tpl.pastelTheme];
                const added = existingTitles.has(tpl.title.toLowerCase());
                const busy = addingId === tpl.id;

                return (
                  <div
                    key={tpl.id}
                    className={cn(
                      "flex flex-col justify-between rounded-[26px] p-4 min-h-[168px]",
                      theme.cardBg,
                    )}
                  >
                    <h3 className="text-[15px] font-semibold leading-snug text-[#111518] dark:text-white">
                      {tpl.title}
                    </h3>

                    <div className="flex items-end justify-between gap-2 pt-4">
                      <div>
                        <p className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                          {tpl.durationDays} days
                        </p>
                        <p className="text-sm font-bold text-[#111518] dark:text-white">
                          {formatReminderTime(tpl.reminderTime)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={added || busy}
                        onClick={() => handleAddTemplate(tpl)}
                        aria-label={
                          added
                            ? `${tpl.title} already added`
                            : `Add ${tpl.title}`
                        }
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition active:scale-95",
                          added
                            ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                            : "bg-white dark:bg-white/15 text-[#111518] dark:text-white shadow-xs hover:scale-105",
                        )}
                      >
                        {added ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Popular Experiments List */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">
              Popular experiments
            </h2>

            <div className="space-y-2.5">
              {popularTemplates.map((tpl) => {
                const theme = PASTEL_THEMES[tpl.pastelTheme];
                const added = existingTitles.has(tpl.title.toLowerCase());
                const busy = addingId === tpl.id;

                return (
                  <button
                    key={tpl.id}
                    type="button"
                    disabled={added || busy}
                    onClick={() => handleAddTemplate(tpl)}
                    className="w-full flex items-center justify-between gap-3 rounded-[22px] bg-white dark:bg-[#1C1B26] p-3.5 text-left border border-black/[0.04] dark:border-white/[0.06] shadow-2xs hover:shadow-sm active:scale-[0.99] transition disabled:opacity-75"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={cn(
                          "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl",
                          theme.cardBg,
                        )}
                      >
                        {tpl.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {tpl.title}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>
                            {formatReminderTime(tpl.reminderTime)} ·{" "}
                            {tpl.durationDays} days
                          </span>
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                        added
                          ? "bg-[#D8EAE8] dark:bg-[#1C2F2E] text-emerald-700 dark:text-emerald-300"
                          : "text-muted-foreground",
                      )}
                    >
                      {added ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        /* My Active Habits List */
        <section className="space-y-3">
          {trackers.length === 0 ? (
            <div className="rounded-[26px] bg-white dark:bg-[#1C1B26] p-8 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                No habits created yet. Pick a template or tap + above!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {trackers.map((tracker, idx) => {
                const theme = getTrackerPastelTheme(tracker, idx);
                const emoji = getTrackerEmoji(tracker);
                return (
                  <Link
                    key={tracker.id}
                    href={`/trackers/${tracker.id}`}
                    className="flex items-center justify-between gap-3 rounded-[22px] bg-white dark:bg-[#1C1B26] p-3.5 border border-black/[0.04] dark:border-white/[0.06] hover:shadow-sm transition"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={cn(
                          "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl",
                          theme.cardBg,
                        )}
                      >
                        {emoji}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {tracker.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {tracker.reminderTime
                            ? `Reminder at ${formatReminderTime(tracker.reminderTime)}`
                            : "View heatmap & streak"}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      <TrackerForm
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={handleCreateCustom}
      />
    </MotionPage>
  );
}
