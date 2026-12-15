// hooks/use-cycle.ts
"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "./use-auth";
import {
  getDocument,
  setDocument,
  deleteDocument,
  subscribeToDocuments,
} from "@/lib/firebase/firestore";
import {
  CycleProfile,
  CycleDailyLog,
  FlowIntensity,
  calculateCycleSnapshot,
} from "@/lib/cycle-engine";
import { format, subDays, differenceInDays, parseISO } from "date-fns";
import { toast } from "sonner";

const CYCLE_PROFILES = "cycleProfiles";
const CYCLE_LOGS = "cycleLogs";

export function useCycle() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<CycleProfile | null>(null);
  const [logs, setLogs] = useState<CycleDailyLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setLogs([]);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);

    getDocument<CycleProfile>(CYCLE_PROFILES, user.uid)
      .then((doc) => {
        if (!active) return;
        if (doc) {
          setProfile(doc);
        } else {
          const defaultStart = format(subDays(new Date(), 10), "yyyy-MM-dd");
          setProfile({
            userId: user.uid,
            averageCycleLength: 28,
            averagePeriodLength: 5,
            lastPeriodStart: defaultStart,
            periodStarts: [defaultStart],
            reminderBeforePeriod: true,
          });
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const unsubLogs = subscribeToDocuments<CycleDailyLog>(
      CYCLE_LOGS,
      [{ field: "userId", operator: "==", value: user.uid }],
      (data) => {
        setLogs(data);
      },
    );

    return () => {
      active = false;
      unsubLogs();
    };
  }, [user]);

  const dailyLogsMap = useMemo(() => {
    const map = new Map<string, CycleDailyLog>();
    logs.forEach((l) => map.set(l.date, l));
    return map;
  }, [logs]);

  const snapshot = useMemo(() => {
    if (!profile) return null;
    return calculateCycleSnapshot(profile, new Date());
  }, [profile]);

  const updateSettings = useCallback(
    async (
      partial: Partial<
        Pick<
          CycleProfile,
          | "averageCycleLength"
          | "averagePeriodLength"
          | "lastPeriodStart"
          | "reminderBeforePeriod"
        >
      >,
    ) => {
      if (!user || !profile) return;
      const nextStarts = partial.lastPeriodStart
        ? Array.from(
            new Set([...(profile.periodStarts || []), partial.lastPeriodStart]),
          ).sort()
        : profile.periodStarts;
      const next: CycleProfile = {
        ...profile,
        ...partial,
        periodStarts: nextStarts,
      };
      setProfile(next);
      try {
        await setDocument(
          CYCLE_PROFILES,
          user.uid,
          next as unknown as Record<string, unknown>,
        );
        toast.success("Cycle preferences updated");
      } catch {
        toast.error("Failed to save cycle settings");
      }
    },
    [user, profile],
  );

  const logPeriodStart = useCallback(
    async (dateStr: string) => {
      if (!user || !profile) return;
      const starts = Array.from(
        new Set([...(profile.periodStarts || []), dateStr]),
      ).sort();
      const next: CycleProfile = {
        ...profile,
        lastPeriodStart: starts[starts.length - 1],
        periodStarts: starts,
      };
      setProfile(next);

      // Also save daily log with medium flow
      const logId = `${user.uid}_${dateStr}`;
      const existing = dailyLogsMap.get(dateStr);
      const nextLog: CycleDailyLog = {
        userId: user.uid,
        date: dateStr,
        flow: existing?.flow && existing.flow !== "none" ? existing.flow : "medium",
        symptoms: existing?.symptoms || [],
        mood: existing?.mood,
        notes: existing?.notes,
      };

      try {
        await Promise.all([
          setDocument(
            CYCLE_PROFILES,
            user.uid,
            next as unknown as Record<string, unknown>,
          ),
          setDocument(
            CYCLE_LOGS,
            logId,
            nextLog as unknown as Record<string, unknown>,
          ),
        ]);
        toast.success(`Period start logged for ${dateStr}`);
      } catch {
        toast.error("Couldn't log period start");
      }
    },
    [user, profile, dailyLogsMap],
  );

  const saveDailyLog = useCallback(
    async (
      dateStr: string,
      data: {
        flow: FlowIntensity;
        symptoms: string[];
        mood?: string;
        notes?: string;
      },
    ) => {
      if (!user) return;
      const logId = `${user.uid}_${dateStr}`;
      const payload: Record<string, unknown> = {
        userId: user.uid,
        date: dateStr,
        flow: data.flow,
        symptoms: data.symptoms,
      };
      if (data.mood) payload.mood = data.mood;
      if (data.notes) payload.notes = data.notes;

      try {
        await setDocument(CYCLE_LOGS, logId, payload);
        toast.success("Daily log saved");
      } catch {
        toast.error("Failed to save daily log");
      }
    },
    [user],
  );

  const deleteDailyLog = useCallback(
    async (dateStr: string) => {
      if (!user) return;
      const logId = `${user.uid}_${dateStr}`;
      try {
        await deleteDocument(CYCLE_LOGS, logId);
        toast.success("Daily log deleted");
      } catch {
        toast.error("Failed to delete daily log");
      }
    },
    [user],
  );

  // Flo-style multi-date period editor: mark or unmark any period days without wiping history
  const savePeriodDates = useCallback(
    async (selectedDates: string[]) => {
      if (!user || !profile) return;
      const sorted = Array.from(new Set(selectedDates)).sort();

      // Group consecutive dates (gap <= 2 days) into distinct period cycles
      const cycleGroups: string[][] = [];
      for (const d of sorted) {
        const lastGroup = cycleGroups[cycleGroups.length - 1];
        if (
          lastGroup &&
          differenceInDays(parseISO(d), parseISO(lastGroup[lastGroup.length - 1])) <= 2
        ) {
          lastGroup.push(d);
        } else {
          cycleGroups.push([d]);
        }
      }

      const startsFromLogs = cycleGroups.map((g) => g[0]);
      const nextStarts =
        startsFromLogs.length > 0
          ? startsFromLogs
          : profile.periodStarts || [profile.lastPeriodStart];

      const nextProfile: CycleProfile = {
        ...profile,
        lastPeriodStart: nextStarts[nextStarts.length - 1],
        periodStarts: nextStarts,
      };
      setProfile(nextProfile);

      const selectedSet = new Set(sorted);
      const writes: Promise<void>[] = [
        setDocument(
          CYCLE_PROFILES,
          user.uid,
          nextProfile as unknown as Record<string, unknown>,
        ),
      ];

      // Add medium flow for newly marked period dates
      for (const d of sorted) {
        const existing = dailyLogsMap.get(d);
        if (!existing || existing.flow === "none") {
          writes.push(
            setDocument(CYCLE_LOGS, `${user.uid}_${d}`, {
              userId: user.uid,
              date: d,
              flow: "medium",
              symptoms: existing?.symptoms || [],
              ...(existing?.mood ? { mood: existing.mood } : {}),
              ...(existing?.notes ? { notes: existing.notes } : {}),
            }),
          );
        }
      }

      // Clear flow for previously marked period dates that were unchecked
      for (const [d, log] of dailyLogsMap.entries()) {
        if (log.flow && log.flow !== "none" && !selectedSet.has(d)) {
          writes.push(
            setDocument(CYCLE_LOGS, `${user.uid}_${d}`, {
              userId: user.uid,
              date: d,
              flow: "none",
              symptoms: log.symptoms || [],
              ...(log.mood ? { mood: log.mood } : {}),
              ...(log.notes ? { notes: log.notes } : {}),
            }),
          );
        }
      }

      try {
        await Promise.all(writes);
        toast.success("Period dates updated");
      } catch {
        toast.error("Couldn't update period dates");
      }
    },
    [user, profile, dailyLogsMap],
  );

  // All dates currently marked as period days (from flow logs or recorded starts)
  const loggedPeriodDates = useMemo(() => {
    const set = new Set<string>();
    logs.forEach((l) => {
      if (l.flow && l.flow !== "none") set.add(l.date);
    });
    return Array.from(set).sort();
  }, [logs]);

  // Flo-style recorded cycles history (newest first)
  const recordedCycles = useMemo(() => {
    const sortedDates = [...loggedPeriodDates];
    const groups: string[][] = [];
    for (const d of sortedDates) {
      const last = groups[groups.length - 1];
      if (
        last &&
        differenceInDays(parseISO(d), parseISO(last[last.length - 1])) <= 2
      ) {
        last.push(d);
      } else {
        groups.push([d]);
      }
    }

    // Fallback to profile.periodStarts if user hasn't logged individual flow days yet
    if (groups.length === 0 && profile?.periodStarts?.length) {
      return [...profile.periodStarts]
        .sort()
        .map((start, idx, arr) => ({
          startDate: start,
          endDate: start,
          periodDays: profile.averagePeriodLength || 5,
          cycleLength:
            idx < arr.length - 1
              ? differenceInDays(parseISO(arr[idx + 1]), parseISO(start))
              : undefined,
        }))
        .reverse();
    }

    return groups
      .map((g, idx) => ({
        startDate: g[0],
        endDate: g[g.length - 1],
        periodDays: g.length,
        cycleLength:
          idx < groups.length - 1
            ? differenceInDays(parseISO(groups[idx + 1][0]), parseISO(g[0]))
            : undefined,
      }))
      .reverse();
  }, [loggedPeriodDates, profile]);

  return {
    profile,
    logs,
    dailyLogsMap,
    loggedPeriodDates,
    recordedCycles,
    snapshot,
    loading,
    updateSettings,
    logPeriodStart,
    savePeriodDates,
    saveDailyLog,
    deleteDailyLog,
  };
}
