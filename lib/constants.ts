// lib/constants.ts

import {
  ColorOption,
  ShapeOption,
  PastelThemeId,
  HabitCategory,
  HabitTemplate,
  Tracker,
} from "./types";

export interface PastelTheme {
  id: PastelThemeId;
  name: string;
  hex: string;
  cardBg: string;
  cardBgDark: string;
  badgeBg: string;
  accent: string;
  dot: string;
}

export const PASTEL_THEMES: Record<PastelThemeId, PastelTheme> = {
  lavender: {
    id: "lavender",
    name: "Lavender",
    hex: "#8B5CF6",
    cardBg: "bg-[#E2D6FA] dark:bg-[#2A223D]",
    cardBgDark: "dark:bg-[#2A223D]",
    badgeBg: "bg-[#D3C1F7] dark:bg-[#3A2E57]",
    accent: "#8B5CF6",
    dot: "#9B7BF7",
  },
  sky: {
    id: "sky",
    name: "Ice Blue",
    hex: "#38BDF8",
    cardBg: "bg-[#DCEBF8] dark:bg-[#1E2B3A]",
    cardBgDark: "dark:bg-[#1E2B3A]",
    badgeBg: "bg-[#C7DFF5] dark:bg-[#283C52]",
    accent: "#3B82F6",
    dot: "#60A5FA",
  },
  blush: {
    id: "blush",
    name: "Blush",
    hex: "#F43F5E",
    cardBg: "bg-[#EDE0E8] dark:bg-[#32222E]",
    cardBgDark: "dark:bg-[#32222E]",
    badgeBg: "bg-[#E2CCD9] dark:bg-[#462E3F]",
    accent: "#EC4899",
    dot: "#D484B0",
  },
  mint: {
    id: "mint",
    name: "Mint",
    hex: "#10B981",
    cardBg: "bg-[#D8EAE8] dark:bg-[#1C2F2E]",
    cardBgDark: "dark:bg-[#1C2F2E]",
    badgeBg: "bg-[#C2DFDC] dark:bg-[#264240]",
    accent: "#10B981",
    dot: "#4EA8A0",
  },
  sand: {
    id: "sand",
    name: "Warm Sand",
    hex: "#F59E0B",
    cardBg: "bg-[#EFE9DB] dark:bg-[#2E2A20]",
    cardBgDark: "dark:bg-[#2E2A20]",
    badgeBg: "bg-[#E4DAC4] dark:bg-[#403A2B]",
    accent: "#D97706",
    dot: "#C9A55C",
  },
  peach: {
    id: "peach",
    name: "Peach",
    hex: "#F97316",
    cardBg: "bg-[#FAE4D3] dark:bg-[#34251C]",
    cardBgDark: "dark:bg-[#34251C]",
    badgeBg: "bg-[#F4D2B8] dark:bg-[#493224]",
    accent: "#F97316",
    dot: "#E59560",
  },
};

export const PASTEL_THEME_LIST: PastelTheme[] = Object.values(PASTEL_THEMES);

export const COLOR_OPTIONS: ColorOption[] = [
  { name: "Lavender", value: "#8B5CF6", gradient: "from-violet-400 to-purple-500" },
  { name: "Ice Blue", value: "#38BDF8", gradient: "from-sky-400 to-blue-500" },
  { name: "Blush", value: "#F43F5E", gradient: "from-rose-400 to-pink-500" },
  { name: "Mint", value: "#10B981", gradient: "from-emerald-400 to-teal-500" },
  { name: "Warm Sand", value: "#F59E0B", gradient: "from-amber-400 to-yellow-500" },
  { name: "Peach", value: "#F97316", gradient: "from-orange-400 to-amber-500" },
];

export const SHAPE_OPTIONS: ShapeOption[] = [
  { name: "Square", value: "square", icon: "■" },
  { name: "Circle", value: "circle", icon: "●" },
  { name: "Diamond", value: "diamond", icon: "◆" },
];

export const EMOJI_PRESETS = [
  "✨",
  "🏃",
  "🧘",
  "💧",
  "📖",
  "🥗",
  "💪",
  "🧠",
  "😴",
  "💊",
  "✍️",
  "🌿",
  "📵",
  "☀️",
  "🎯",
  "❤️",
];

export const HABIT_CATEGORIES: { id: HabitCategory; label: string }[] = [
  { id: "health", label: "Health" },
  { id: "fitness", label: "Fitness" },
  { id: "mindfulness", label: "Mindfulness" },
  { id: "learning", label: "Learning" },
  { id: "lifestyle", label: "Lifestyle" },
];

export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Backwards-compatible exports for legacy components
export const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
export const HEATMAP_WEEKS_VISIBLE = 16;
export const DEFAULT_HABIT_ICON = "Sparkles";
export const HABIT_ICON_KEYWORDS: { keywords: string[]; icon: string }[] = [
  { keywords: ["run", "walk", "gym", "workout", "exercise"], icon: "Activity" },
  { keywords: ["read", "book", "study", "learn"], icon: "BookOpen" },
  { keywords: ["water", "drink", "hydrate"], icon: "Droplets" },
  { keywords: ["health", "meds", "sleep", "love"], icon: "Heart" },
];

export const HABIT_TEMPLATES: HabitTemplate[] = [
  {
    id: "quiet-space",
    title: "Make space for quiet alone",
    subtitle: "15 mins of calm without screens",
    icon: "🌿",
    pastelTheme: "mint",
    category: "mindfulness",
    reminderTime: "18:15",
    durationDays: 14,
    goalCount: 1,
    unit: "session",
    featured: true,
  },
  {
    id: "note-something-liked",
    title: "Note down something you like",
    subtitle: "Daily gratitude & reflection note",
    icon: "✍️",
    pastelTheme: "sand",
    category: "mindfulness",
    reminderTime: "20:00",
    durationDays: 14,
    goalCount: 1,
    unit: "note",
    featured: true,
  },
  {
    id: "social-media-detox",
    title: "Social Media Detox",
    subtitle: "30 mins screen-free focus window",
    icon: "📵",
    pastelTheme: "lavender",
    category: "lifestyle",
    reminderTime: "10:00",
    durationDays: 21,
    goalCount: 1,
    unit: "session",
  },
  {
    id: "read-before-bed",
    title: "Read a book before bed",
    subtitle: "20 pages to unwind before sleep",
    icon: "📖",
    pastelTheme: "sky",
    category: "learning",
    reminderTime: "21:30",
    durationDays: 30,
    goalCount: 1,
    unit: "chapter",
  },
  {
    id: "meditation",
    title: "Meditation",
    subtitle: "10 mins mindful breathing",
    icon: "🧘",
    pastelTheme: "blush",
    category: "mindfulness",
    reminderTime: "08:00",
    durationDays: 21,
    goalCount: 1,
    unit: "session",
  },
  {
    id: "hydration",
    title: "Drink Water",
    subtitle: "Stay hydrated throughout the day",
    icon: "💧",
    pastelTheme: "sky",
    category: "health",
    reminderTime: "11:00",
    durationDays: 30,
    goalCount: 8,
    unit: "glasses",
  },
  {
    id: "vitamins-supplements",
    title: "Meds & Supplements",
    subtitle: "Daily vitamins & wellness check",
    icon: "💊",
    pastelTheme: "blush",
    category: "health",
    reminderTime: "09:00",
    durationDays: 30,
    goalCount: 1,
    unit: "dose",
  },
  {
    id: "morning-run",
    title: "Morning Walk or Run",
    subtitle: "Get outside and move your body",
    icon: "🏃",
    pastelTheme: "peach",
    category: "fitness",
    reminderTime: "07:30",
    durationDays: 14,
    goalCount: 1,
    unit: "run",
  },
];

const LEGACY_COLOR_TO_PASTEL: Record<string, PastelThemeId> = {
  "#10B981": "mint",
  "#10b981": "mint",
  "#0EA5E9": "sky",
  "#38BDF8": "sky",
  "#3B82F6": "sky",
  "#8B5CF6": "lavender",
  "#A855F7": "lavender",
  "#D946EF": "blush",
  "#F43F5E": "blush",
  "#EC4899": "blush",
  "#F59E0B": "sand",
  "#EAB308": "sand",
  "#06B6D4": "mint",
  "#F97316": "peach",
};

const ORDER_FALLBACK: PastelThemeId[] = [
  "sky",
  "blush",
  "mint",
  "sand",
  "lavender",
  "peach",
];

export function getTrackerPastelTheme(
  tracker: Pick<Tracker, "pastelTheme" | "color">,
  index = 0,
): PastelTheme {
  if (tracker.pastelTheme && PASTEL_THEMES[tracker.pastelTheme]) {
    return PASTEL_THEMES[tracker.pastelTheme];
  }
  const mapped = tracker.color ? LEGACY_COLOR_TO_PASTEL[tracker.color] : undefined;
  if (mapped) {
    return PASTEL_THEMES[mapped];
  }
  return PASTEL_THEMES[ORDER_FALLBACK[index % ORDER_FALLBACK.length]];
}

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

export function getTrackerEmoji(
  tracker: Pick<Tracker, "icon" | "title">,
): string {
  if (tracker.icon) return tracker.icon;
  const match = tracker.title.match(EMOJI_REGEX);
  if (match) return match[0];
  return "✨";
}

export function formatReminderTime(time?: string): string {
  if (!time) return "";
  const [hStr, mStr] = time.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}
