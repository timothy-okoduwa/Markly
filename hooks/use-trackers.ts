// hooks/use-trackers.ts

"use client";

import { useState, useEffect } from "react";
import { Tracker, TrackerInput } from "@/lib/types";
import { TrackerService } from "@/services/tracker.service";
import { EntryService } from "@/services/entry.service";
import { subscribeToDocuments, COLLECTIONS } from "@/lib/firebase/firestore";
import { useAuth } from "./use-auth";
import { toast } from "sonner";

export function useTrackers() {
  const { user } = useAuth();
  const [trackers, setTrackers] = useState<Tracker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setTrackers([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = subscribeToDocuments<Tracker>(
      COLLECTIONS.TRACKERS,
      [{ field: "userId", operator: "==", value: user.uid }],
      (data) => {
        setTrackers(data);
        setLoading(false);
        setError(null);
      },
      "createdAt",
      "asc",
    );

    return () => unsubscribe();
  }, [user]);

  const createTracker = async (input: TrackerInput): Promise<string | null> => {
    if (!user) return null;

    try {
      const trackerId = await TrackerService.createTracker(user.uid, input);
      toast.success(`"${input.title}" added to your habits`);
      return trackerId;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to create habit";
      toast.error(errorMessage);
      return null;
    }
  };

  const updateTracker = async (
    trackerId: string,
    updates: Partial<TrackerInput>,
  ): Promise<void> => {
    try {
      await TrackerService.updateTracker(trackerId, updates);
      toast.success("Habit updated");
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to update habit";
      toast.error(errorMessage);
    }
  };

  const deleteTracker = async (trackerId: string): Promise<void> => {
    try {
      await EntryService.deleteTrackerEntries(trackerId);
      await TrackerService.deleteTracker(trackerId);
      toast.success("Habit deleted");
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to delete habit";
      toast.error(errorMessage);
    }
  };

  const refetch = async () => {
    if (!user) return;
    try {
      const data = await TrackerService.getUserTrackers(user.uid);
      setTrackers(data);
    } catch (err) {
      console.error("Error refetching trackers:", err);
    }
  };

  return {
    trackers,
    loading,
    error,
    createTracker,
    updateTracker,
    deleteTracker,
    refetch,
  };
}
