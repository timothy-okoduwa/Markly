// components/trackers/tracker-form.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  PASTEL_THEME_LIST,
  PASTEL_THEMES,
  EMOJI_PRESETS,
  HABIT_CATEGORIES,
  getTrackerPastelTheme,
  getTrackerEmoji,
} from "@/lib/constants";
import {
  HabitCategory,
  PastelThemeId,
  Tracker,
  TrackerInput,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { Bell, Minus, Plus } from "lucide-react";
import { CustomTimePicker } from "@/components/ui/custom-pickers";

interface TrackerFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTracker?: Tracker | null;
  onSubmit: (input: TrackerInput) => Promise<void>;
}

const INTERVAL_PRESETS = [
  { label: "10m", value: 10 },
  { label: "15m", value: 15 },
  { label: "20m", value: 20 },
  { label: "30m", value: 30 },
  { label: "45m", value: 45 },
  { label: "1h", value: 60 },
  { label: "2h", value: 120 },
];

export function TrackerForm({
  open,
  onOpenChange,
  initialTracker,
  onSubmit,
}: TrackerFormProps) {
  const [title, setTitle] = useState("");
  const [icon, setIcon] = useState("✨");
  const [pastelTheme, setPastelTheme] = useState<PastelThemeId>("lavender");
  const [category, setCategory] = useState<HabitCategory>("health");
  const [goalCount, setGoalCount] = useState(1);
  const [unit, setUnit] = useState("");
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState("18:00");
  const [reminderMode, setReminderMode] = useState<"once" | "interval">("once");
  const [reminderIntervalMinutes, setReminderIntervalMinutes] = useState(30);
  const [reminderEndTime, setReminderEndTime] = useState("22:00");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialTracker) {
        setTitle(initialTracker.title);
        setIcon(getTrackerEmoji(initialTracker));
        setPastelTheme(getTrackerPastelTheme(initialTracker).id);
        setCategory(initialTracker.category || "health");
        setGoalCount(initialTracker.goalCount ?? 1);
        setUnit(initialTracker.unit || "");
        setReminderEnabled(Boolean(initialTracker.reminderEnabled));
        setReminderTime(initialTracker.reminderTime || "18:00");
        const existingInterval = initialTracker.reminderIntervalMinutes ?? 0;
        setReminderMode(existingInterval > 0 ? "interval" : "once");
        setReminderIntervalMinutes(existingInterval > 0 ? existingInterval : 30);
        setReminderEndTime(initialTracker.reminderEndTime || "22:00");
        setNotes(initialTracker.notes || "");
      } else {
        setTitle("");
        setIcon("✨");
        setPastelTheme("lavender");
        setCategory("health");
        setGoalCount(1);
        setUnit("");
        setReminderEnabled(false);
        setReminderTime("18:00");
        setReminderMode("once");
        setReminderIntervalMinutes(30);
        setReminderEndTime("22:00");
        setNotes("");
      }
    }
  }, [open, initialTracker]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      const themeObj = PASTEL_THEMES[pastelTheme];
      await onSubmit({
        title: title.trim(),
        color: themeObj.hex,
        shape: initialTracker?.shape || "circle",
        icon,
        pastelTheme,
        category,
        goalCount,
        unit: unit.trim() || undefined,
        reminderEnabled,
        reminderTime: reminderEnabled ? reminderTime : undefined,
        reminderIntervalMinutes:
          reminderEnabled && reminderMode === "interval"
            ? Math.max(1, Math.min(720, Math.floor(reminderIntervalMinutes || 30)))
            : null,
        reminderEndTime:
          reminderEnabled && reminderMode === "interval"
            ? reminderEndTime
            : null,
        notes: notes.trim() || undefined,
      });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px] max-h-[90dvh] overflow-y-auto rounded-[28px] p-6">
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl font-bold tracking-tight">
            {initialTracker ? "Edit Habit" : "New Habit"}
          </DialogTitle>
          <DialogDescription>
            {initialTracker
              ? "Update your habit details, pastel card theme, or reminder."
              : "Design a calm daily ritual you want to stay consistent with."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-2">
          {/* Habit Name */}
          <div className="space-y-2">
            <Label htmlFor="habit-title" className="text-xs font-semibold">
              Habit Name
            </Label>
            <Input
              id="habit-title"
              placeholder="e.g., Morning Run, Read 20 pages, Drink Water"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              autoFocus
              className="h-12 rounded-2xl bg-muted/50 border-transparent focus:border-foreground/20 text-sm"
            />
          </div>

          {/* Emoji Picker */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">Icon</Label>
            <div className="flex flex-wrap gap-2">
              {EMOJI_PRESETS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setIcon(em)}
                  aria-label={`Select icon ${em}`}
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-2xl text-lg transition active:scale-95",
                    icon === em
                      ? "bg-[#111518] dark:bg-[#E2D6FA] ring-2 ring-[#111518] dark:ring-[#E2D6FA] scale-105"
                      : "bg-muted/70 hover:bg-muted",
                  )}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          {/* Pastel Card Theme */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">Card Color</Label>
            <div className="grid grid-cols-6 gap-2">
              {PASTEL_THEME_LIST.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => setPastelTheme(theme.id)}
                  aria-label={`Select ${theme.name} theme`}
                  className={cn(
                    "flex flex-col items-center justify-center h-11 rounded-2xl transition active:scale-95",
                    theme.cardBg,
                    pastelTheme === theme.id
                      ? "ring-2 ring-[#111518] dark:ring-white scale-105"
                      : "opacity-80 hover:opacity-100",
                  )}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: theme.dot }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">Category</Label>
            <div className="flex flex-wrap gap-1.5">
              {HABIT_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                    category === cat.id
                      ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                      : "bg-muted/70 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Daily Goal & Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Daily Target</Label>
              <div className="flex items-center justify-between rounded-2xl bg-muted/50 px-2 py-1.5 h-11">
                <button
                  type="button"
                  aria-label="Decrease daily target"
                  onClick={() => setGoalCount((c) => Math.max(1, c - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-background shadow-xs active:scale-95"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-sm font-bold">{goalCount}</span>
                <button
                  type="button"
                  aria-label="Increase daily target"
                  onClick={() => setGoalCount((c) => Math.min(50, c + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-background shadow-xs active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="habit-unit" className="text-xs font-semibold">
                Unit (optional)
              </Label>
              <Input
                id="habit-unit"
                placeholder="glasses, mins…"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="h-11 rounded-2xl bg-muted/50 border-transparent text-sm"
              />
            </div>
          </div>

          {/* Reminder Toggle + Time */}
          <div className="rounded-2xl bg-muted/50 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Bell className="h-4 w-4 text-foreground" />
                <div>
                  <p className="text-xs font-semibold">Daily Push Reminder</p>
                  <p className="text-[11px] text-muted-foreground">
                    Gentle nudge at your chosen time
                  </p>
                </div>
              </div>
              <Switch
                checked={reminderEnabled}
                onCheckedChange={setReminderEnabled}
                aria-label="Enable daily reminder"
              />
            </div>

            {reminderEnabled && (
              <div className="space-y-3 pt-2 border-t border-border/60">
                {/* Mode switcher: Once a day vs Recurring interval */}
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-background/70 p-1">
                  <button
                    type="button"
                    onClick={() => setReminderMode("once")}
                    className={cn(
                      "rounded-lg py-1.5 text-xs font-semibold transition-all",
                      reminderMode === "once"
                        ? "bg-foreground text-background shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Once a day
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReminderMode("interval");
                      if (!initialTracker?.reminderTime && reminderTime === "18:00") {
                        setReminderTime("08:00");
                      }
                    }}
                    className={cn(
                      "rounded-lg py-1.5 text-xs font-semibold transition-all",
                      reminderMode === "interval"
                        ? "bg-foreground text-background shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Repeat every…
                  </button>
                </div>

                {reminderMode === "once" ? (
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-foreground">
                      Reminder time
                    </span>
                    <CustomTimePicker
                      value={reminderTime}
                      onChange={setReminderTime}
                      ariaLabel="Reminder time"
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-foreground">
                        Repeat interval
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {INTERVAL_PRESETS.map((preset) => (
                          <button
                            key={preset.value}
                            type="button"
                            onClick={() => setReminderIntervalMinutes(preset.value)}
                            className={cn(
                              "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all border",
                              reminderIntervalMinutes === preset.value
                                ? "bg-foreground text-background border-foreground"
                                : "bg-background/70 text-foreground border-border/60 hover:bg-background",
                            )}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-muted-foreground">
                          Custom minutes
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setReminderIntervalMinutes((prev) =>
                                Math.max(1, prev - 5),
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-background/80 hover:bg-background border border-border/60"
                            aria-label="Decrease interval minutes"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <div className="flex items-center gap-1 rounded-full bg-background/80 border border-border/60 px-2.5 h-7">
                            <input
                              type="number"
                              min={1}
                              max={720}
                              value={reminderIntervalMinutes}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                if (!Number.isNaN(v)) {
                                  setReminderIntervalMinutes(
                                    Math.max(1, Math.min(720, Math.floor(v))),
                                  );
                                }
                              }}
                              aria-label="Custom interval in minutes"
                              className="w-10 bg-transparent text-center text-xs font-bold tabular-nums outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <span className="text-[11px] text-muted-foreground">
                              min
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setReminderIntervalMinutes((prev) =>
                                Math.min(720, prev + 5),
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-background/80 hover:bg-background border border-border/60"
                            aria-label="Increase interval minutes"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="space-y-1">
                        <span className="text-[11px] font-medium text-muted-foreground block">
                          Starts at
                        </span>
                        <CustomTimePicker
                          value={reminderTime}
                          onChange={setReminderTime}
                          ariaLabel="Start time"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] font-medium text-muted-foreground block">
                          Stops at
                        </span>
                        <CustomTimePicker
                          value={reminderEndTime}
                          onChange={setReminderEndTime}
                          ariaLabel="End time"
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-muted-foreground leading-snug">
                      Repeats every {reminderIntervalMinutes} min between{" "}
                      {reminderTime} and {reminderEndTime} until your daily goal
                      is met.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 pt-1 sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !title.trim()}
              className="rounded-full bg-[#111518] text-white hover:bg-[#111518]/90 dark:bg-[#E2D6FA] dark:text-[#111518] px-6 font-semibold"
            >
              {submitting
                ? "Saving…"
                : initialTracker
                  ? "Save Changes"
                  : "Create Habit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
