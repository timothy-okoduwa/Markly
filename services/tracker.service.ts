// services/tracker.service.ts

import {
  createDocument,
  getDocument,
  updateDocument,
  deleteDocument,
  queryDocuments,
  COLLECTIONS,
} from "@/lib/firebase/firestore";
import { Tracker, TrackerInput } from "@/lib/types";

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }
  return result as Partial<T>;
}

export class TrackerService {
  static async createTracker(
    userId: string,
    input: TrackerInput,
  ): Promise<string> {
    const clean = stripUndefined({
      userId,
      title: input.title,
      color: input.color,
      shape: input.shape || "circle",
      icon: input.icon,
      pastelTheme: input.pastelTheme,
      category: input.category,
      goalCount: input.goalCount ?? 1,
      unit: input.unit,
      frequencyDays: input.frequencyDays,
      reminderTime: input.reminderTime,
      reminderEnabled: input.reminderEnabled ?? false,
      reminderIntervalMinutes: input.reminderIntervalMinutes ?? null,
      reminderEndTime: input.reminderEndTime ?? null,
      notes: input.notes,
      durationDays: input.durationDays,
    });

    const trackerId = await createDocument<Tracker>(
      COLLECTIONS.TRACKERS,
      clean as Omit<Tracker, "id">,
    );

    return trackerId;
  }

  static async getTracker(trackerId: string): Promise<Tracker | null> {
    return await getDocument<Tracker>(COLLECTIONS.TRACKERS, trackerId);
  }

  static async getUserTrackers(userId: string): Promise<Tracker[]> {
    return await queryDocuments<Tracker>(
      COLLECTIONS.TRACKERS,
      [{ field: "userId", operator: "==", value: userId }],
      "createdAt",
      "desc",
    );
  }

  static async updateTracker(
    trackerId: string,
    updates: Partial<TrackerInput>,
  ): Promise<void> {
    const clean = stripUndefined(updates as Record<string, unknown>);
    await updateDocument(COLLECTIONS.TRACKERS, trackerId, clean);
  }

  static async deleteTracker(trackerId: string): Promise<void> {
    await deleteDocument(COLLECTIONS.TRACKERS, trackerId);
  }
}
