// hooks/use-daily-reminders.ts
"use client";

import { useEffect } from "react";
import { useTrackers } from "./use-trackers";
import { useAllEntries } from "./use-all-entries";
import { useUserPrefs } from "./use-user-prefs";
import { format } from "date-fns";
import { toast } from "sonner";
import { evaluateHabitReminder } from "@/lib/reminder-utils";

const SLOT_TIME_MAP: Record<string, string> = {
  morning: "08:00",
  afternoon: "13:00",
  evening: "19:30",
};

function notifyViaSW(title: string, body: string, url: string, tag: string) {
  if (
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "granted" &&
    "serviceWorker" in navigator
  ) {
    navigator.serviceWorker.ready
      .then((reg) => {
        if (reg.active) {
          reg.active.postMessage({
            type: "SHOW_NOTIFICATION",
            payload: { title, body, url, tag },
          });
        }
      })
      .catch(() => {});
  }
}

export function useDailyReminders() {
  const { trackers } = useTrackers();
  const { getCountForDate } = useAllEntries(trackers);
  const { prefs } = useUserPrefs();

  useEffect(() => {
    if (typeof window === "undefined" || trackers.length === 0) return;

    const checkReminders = () => {
      const now = new Date();
      const todayStr = format(now, "yyyy-MM-dd");
      const nowMinutes = now.getHours() * 60 + now.getMinutes();

      // 1. Per-habit scheduled reminders for unscored habits
      for (const tracker of trackers) {
        if (!tracker.reminderEnabled || !tracker.reminderTime) continue;
        const goal = Math.max(1, tracker.goalCount ?? 1);
        const doneCount = getCountForDate(tracker.id, todayStr);
        if (doneCount >= goal) continue;

        const { due, slotIndex } = evaluateHabitReminder({
          reminderTime: tracker.reminderTime,
          reminderIntervalMinutes: tracker.reminderIntervalMinutes,
          reminderEndTime: tracker.reminderEndTime,
          currentTotalMinutes: nowMinutes,
          onceWindowMinutes: 15,
        });

        if (due) {
          const tag =
            slotIndex !== null
              ? `habit-${tracker.id}-${todayStr}-slot-${slotIndex}`
              : `habit-${tracker.id}-${todayStr}`;
          const sentKey = `markly-${tag}`;
          if (!window.localStorage.getItem(sentKey)) {
            window.localStorage.setItem(sentKey, "1");
            const title = `${tracker.icon || "✨"} Time to score ${tracker.title}`;
            const body =
              slotIndex !== null
                ? `Recurring reminder (every ${tracker.reminderIntervalMinutes}m) — tap to log.`
                : "Tap to log today's progress and keep your streak alive.";
            notifyViaSW(title, body, `/trackers/${tracker.id}`, tag);
            toast.info(title, { description: body });
          }
        }
      }

      // 2. Daily digest reminder slot (morning / afternoon / evening)
      const slotTime = SLOT_TIME_MAP[prefs.reminderSlot];
      if (slotTime) {
        const unscored = trackers.filter(
          (t) => getCountForDate(t.id, todayStr) < Math.max(1, t.goalCount ?? 1),
        );
        if (unscored.length > 0) {
          const [h, m] = slotTime.split(":").map(Number);
          const diff = nowMinutes - (h * 60 + m);
          if (diff >= 0 && diff < 15) {
            const digestKey = `markly-digest-${todayStr}-${prefs.reminderSlot}`;
            if (!window.localStorage.getItem(digestKey)) {
              window.localStorage.setItem(digestKey, "1");
              const title = `${prefs.companionName || "Momo"}: ${unscored.length} habit${unscored.length === 1 ? "" : "s"} left today`;
              const body = "Open Markly to score your daily habits.";
              notifyViaSW(title, body, "/dashboard", digestKey);
              toast.info(title, { description: body });
            }
          }
        }
      }
    };

    checkReminders();
    const interval = window.setInterval(checkReminders, 60_000);
    return () => window.clearInterval(interval);
  }, [trackers, getCountForDate, prefs.reminderSlot, prefs.companionName]);
}
