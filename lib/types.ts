// lib/types.ts

import { Timestamp } from "firebase/firestore";

export type TrackerShape = "square" | "circle" | "diamond";

export type PastelThemeId =
  | "lavender"
  | "mint"
  | "sand"
  | "sky"
  | "blush"
  | "peach";

export type HabitCategory =
  | "health"
  | "mindfulness"
  | "fitness"
  | "learning"
  | "lifestyle";

export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Tracker {
  id: string;
  userId: string;
  title: string;
  color: string;
  shape: TrackerShape;
  // Enhanced optional fields (backwards-compatible with existing Firestore docs)
  icon?: string;
  pastelTheme?: PastelThemeId;
  category?: HabitCategory;
  goalCount?: number;
  unit?: string;
  frequencyDays?: number[]; // 0=Sun..6=Sat; empty/undefined = daily
  reminderTime?: string; // "HH:mm"
  reminderEnabled?: boolean;
  reminderIntervalMinutes?: number | null; // null/0 = once daily; >0 = repeat every N mins
  reminderEndTime?: string | null; // "HH:mm" end of recurring window
  notes?: string;
  durationDays?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface TrackerInput {
  title: string;
  color: string;
  shape?: TrackerShape;
  icon?: string;
  pastelTheme?: PastelThemeId;
  category?: HabitCategory;
  goalCount?: number;
  unit?: string;
  frequencyDays?: number[];
  reminderTime?: string;
  reminderEnabled?: boolean;
  reminderIntervalMinutes?: number | null;
  reminderEndTime?: string | null;
  notes?: string;
  durationDays?: number;
}

export interface Entry {
  id: string;
  trackerId: string;
  userId: string;
  date: string; // YYYY-MM-DD format
  timestamp?: Timestamp;
}

export interface TrackerWithEntries extends Tracker {
  entries: Entry[];
}

export interface Stats {
  totalDays: number;
  currentStreak: number;
  longestStreak: number;
  monthlyCount: number;
  lastMarkedDate: string | null;
}

export interface HeatmapCell {
  date: string;
  count: number;
  isMarked: boolean;
}

export interface HeatmapWeek {
  days: HeatmapCell[];
}

export interface ColorOption {
  name: string;
  value: string;
  gradient: string;
}

export interface ShapeOption {
  name: string;
  value: TrackerShape;
  icon: string;
}

export interface HabitTemplate {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  pastelTheme: PastelThemeId;
  category: HabitCategory;
  reminderTime: string;
  durationDays: number;
  goalCount: number;
  unit: string;
  featured?: boolean;
}
