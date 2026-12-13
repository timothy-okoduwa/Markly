// hooks/use-all-entries.ts

"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { Entry, Tracker } from "@/lib/types";
import { subscribeToDocuments, COLLECTIONS } from "@/lib/firebase/firestore";
import { EntryService } from "@/services/entry.service";
import { useAuth } from "./use-auth";
import { format, subDays } from "date-fns";
import { toast } from "sonner";

interface TrackerEntries {
  tracker: Tracker;
  entries: Entry[];
}

export function useAllEntries(trackers: Tracker[]) {
  const { user } = useAuth();
  const [allEntries, setAllEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setAllEntries([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = subscribeToDocuments<Entry>(
      COLLECTIONS.ENTRIES,
      [{ field: "userId", operator: "==", value: user.uid }],
      (data) => {
        setAllEntries(data);
        setLoading(false);
      },
      "date",
      "desc",
    );

    return () => unsubscribe();
  }, [user]);

  // Combine trackers with their entries
  const allTrackerEntries = useMemo<TrackerEntries[]>(() => {
    return trackers.map((tracker) => {
      const entries = allEntries.filter((e) => e.trackerId === tracker.id);
      return { tracker, entries };
    });
  }, [trackers, allEntries]);

  // Quick lookup: trackerId -> Map<dateString, Entry[]>
  const entryDateMap = useMemo(() => {
    const map = new Map<string, Map<string, Entry[]>>();
    allTrackerEntries.forEach(({ tracker, entries }) => {
      const byDate = new Map<string, Entry[]>();
      entries.forEach((e) => {
        const list = byDate.get(e.date) || [];
        list.push(e);
        byDate.set(e.date, list);
      });
      map.set(tracker.id, byDate);
    });
    return map;
  }, [allTrackerEntries]);

  const entryDateSets = useMemo(() => {
    const map = new Map<string, Set<string>>();
    entryDateMap.forEach((byDate, trackerId) => {
      map.set(trackerId, new Set(byDate.keys()));
    });
    return map;
  }, [entryDateMap]);

  const getCountForDate = useCallback(
    (trackerId: string, dateString: string): number => {
      return entryDateMap.get(trackerId)?.get(dateString)?.length ?? 0;
    },
    [entryDateMap],
  );

  const isDateMarkedForTracker = useCallback(
    (trackerId: string, dateString: string): boolean => {
      return getCountForDate(trackerId, dateString) > 0;
    },
    [getCountForDate],
  );

  /**
   * Optimistic check-in / increment for any habit on any date.
   * For goalCount === 1, toggles between 0 and 1.
   * For goalCount > 1, increments up to goalCount, then resets to 0 on next tap.
   */
  const toggleEntryForDate = useCallback(
    async (tracker: Tracker, date: Date): Promise<void> => {
      if (!user) return;
      const dateStr = format(date, "yyyy-MM-dd");
      const existing = entryDateMap.get(tracker.id)?.get(dateStr) ?? [];
      const goal = Math.max(1, tracker.goalCount ?? 1);

      // Snapshot for rollback
      const previous = allEntries;

      if (existing.length >= goal) {
        // Clear all entries for this tracker on this date (optimistic)
        const idsToRemove = new Set(existing.map((e) => e.id));
        setAllEntries((prev) => prev.filter((e) => !idsToRemove.has(e.id)));
        try {
          await Promise.all(
            existing
              .filter((e) => !e.id.startsWith("opt_"))
              .map((e) => EntryService.deleteEntry(e.id)),
          );
        } catch {
          setAllEntries(previous);
          toast.error("Couldn't update habit. Please try again.");
        }
      } else {
        // Add one completion optimistically
        const optimisticEntry: Entry = {
          id: `opt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          trackerId: tracker.id,
          userId: user.uid,
          date: dateStr,
        };
        setAllEntries((prev) => [optimisticEntry, ...prev]);
        try {
          await EntryService.createEntry(user.uid, tracker.id, date);
        } catch {
          setAllEntries(previous);
          toast.error("Couldn't save check-in. Please try again.");
        }
      }
    },
    [user, entryDateMap, allEntries],
  );

  const globalStats = useMemo(() => {
    const totalCompleted = allEntries.length;
    const today = new Date();
    const todayStr = format(today, "yyyy-MM-dd");

    const last7Days = new Set<string>();
    const last30Days = new Set<string>();
    for (let i = 0; i < 7; i++) {
      last7Days.add(format(subDays(today, i), "yyyy-MM-dd"));
    }
    for (let i = 0; i < 30; i++) {
      last30Days.add(format(subDays(today, i), "yyyy-MM-dd"));
    }

    let weeklyCompletions = 0;
    let monthlyCompletions = 0;
    const allDates = new Set<string>();

    allEntries.forEach((e) => {
      allDates.add(e.date);
      if (last7Days.has(e.date)) weeklyCompletions++;
      if (last30Days.has(e.date)) monthlyCompletions++;
    });

    // Active streak: consecutive days ending today or yesterday
    let activeStreak = 0;
    const startOffset = allDates.has(todayStr) ? 0 : 1;
    for (let i = startOffset; i < 365; i++) {
      const ds = format(subDays(today, i), "yyyy-MM-dd");
      if (allDates.has(ds)) {
        activeStreak++;
      } else {
        break;
      }
    }

    // Longest streak
    const sortedDates = Array.from(allDates).sort();
    let longestStreak = 0;
    let run = sortedDates.length > 0 ? 1 : 0;
    for (let i = 1; i < sortedDates.length; i++) {
      const prev = new Date(sortedDates[i - 1] + "T00:00:00");
      const curr = new Date(sortedDates[i] + "T00:00:00");
      const diffDays = Math.round(
        (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24),
      );
      if (diffDays === 1) {
        run++;
      } else {
        longestStreak = Math.max(longestStreak, run);
        run = 1;
      }
    }
    longestStreak = Math.max(longestStreak, run);

    const totalTrackers = trackers.length;
    let completedToday = 0;
    allTrackerEntries.forEach(({ tracker, entries }) => {
      const goal = Math.max(1, tracker.goalCount ?? 1);
      const countToday = entries.filter((e) => e.date === todayStr).length;
      if (countToday >= goal) completedToday++;
    });
    const completionPercent =
      totalTrackers > 0
        ? Math.round((completedToday / totalTrackers) * 100)
        : 0;

    return {
      totalCompleted,
      allTime: totalCompleted,
      activeStreak,
      longestStreak,
      weeklyCompletions,
      monthlyCompletions,
      completionPercent,
      completedToday,
      totalTrackers,
    };
  }, [allEntries, allTrackerEntries, trackers]);

  return {
    allEntries,
    allTrackerEntries,
    loading,
    entryDateSets,
    getCountForDate,
    isDateMarkedForTracker,
    toggleEntryForDate,
    globalStats,
  };
}
