// hooks/use-cycle.ts
"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "./use-auth";
import {
  getDocument,
  setDocument,
  subscribeToDocuments,
} from "@/lib/firebase/firestore";
import {
  CycleProfile,
  CycleDailyLog,
  FlowIntensity,
  calculateCycleSnapshot,
} from "@/lib/cycle-engine";
import { format, subDays } from "date-fns";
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

  return {
    profile,
    logs,
    dailyLogsMap,
    snapshot,
    loading,
    updateSettings,
    logPeriodStart,
    saveDailyLog,
  };
}
