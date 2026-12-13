// lib/cycle-engine.ts
// Clinical-grade menstrual cycle calculation engine grounded in ACOG / reproductive physiology:
// - Luteal phase constant (~14 days prior to next expected menstruation)
// - Fertile window: ovulation - 5 days (sperm survival) through ovulation + 1 day (egg viability)
// - Rolling average cycle length with clinical outlier filtering (18–60 days)

import {
  addDays,
  differenceInDays,
  format,
  parseISO,
  startOfDay,
} from "date-fns";

export type CyclePhaseId = "menstrual" | "follicular" | "ovulation" | "luteal";

export type FlowIntensity = "none" | "spotting" | "light" | "medium" | "heavy";

export interface CycleProfile {
  userId: string;
  averageCycleLength: number; // Default 28 (clinical normal range: 21–35 days)
  averagePeriodLength: number; // Default 5 (clinical normal range: 2–7 days)
  lastPeriodStart: string; // YYYY-MM-DD
  periodStarts: string[]; // Sorted YYYY-MM-DD start dates
  reminderBeforePeriod?: boolean;
}

export interface CycleDailyLog {
  id?: string;
  userId: string;
  date: string; // YYYY-MM-DD
  flow: FlowIntensity;
  symptoms: string[];
  mood?: string;
  bbt?: number; // Basal body temp (°C)
  notes?: string;
}

export interface PhaseInfo {
  id: CyclePhaseId;
  name: string;
  shortLabel: string;
  hormones: string;
  biology: string;
  habitGuidance: string;
  cardBg: string;
  badgeColor: string;
  accentHex: string;
}

export const CYCLE_PHASES: Record<CyclePhaseId, PhaseInfo> = {
  menstrual: {
    id: "menstrual",
    name: "Menstrual Phase",
    shortLabel: "Period",
    hormones: "Estrogen & Progesterone at baseline",
    biology:
      "The uterine lining (endometrium) sheds as progesterone and estrogen drop to their lowest point. Prostaglandins cause gentle uterine contractions.",
    habitGuidance:
      "Prioritize rest, warm hydration, iron-rich meals, and gentle mobility or stretching.",
    cardBg: "bg-[#EDE0E8] dark:bg-[#34202C]",
    badgeColor: "bg-rose-500 text-white",
    accentHex: "#E11D48",
  },
  follicular: {
    id: "follicular",
    name: "Follicular Phase",
    shortLabel: "Follicular",
    hormones: "FSH active · Estradiol rising steadily",
    biology:
      "Follicle-Stimulating Hormone (FSH) matures ovarian follicles while rising estrogen rebuilds the endometrial lining. Energy, mood, and cognitive focus climb.",
    habitGuidance:
      "Great window for challenging workouts, starting new habit experiments, and deep focus work.",
    cardBg: "bg-[#DCEBF8] dark:bg-[#1D2B3A]",
    badgeColor: "bg-sky-500 text-white",
    accentHex: "#0284C7",
  },
  ovulation: {
    id: "ovulation",
    name: "Ovulation & Fertile Window",
    shortLabel: "Fertile",
    hormones: "Estrogen peaks · LH surge triggers ovulation",
    biology:
      "A sharp Luteinizing Hormone (LH) surge releases a mature egg ~24–36 hours later. Because sperm can survive up to 5 days and the egg ~24 hours, this 6-day window carries peak fertility.",
    habitGuidance:
      "Energy and communication peak—ideal for social connection, high-intensity training, and big milestones.",
    cardBg: "bg-[#D8EAE8] dark:bg-[#1B3130]",
    badgeColor: "bg-teal-600 text-white",
    accentHex: "#0D9488",
  },
  luteal: {
    id: "luteal",
    name: "Luteal Phase",
    shortLabel: "Luteal",
    hormones: "Progesterone rises & dominates · Late drop",
    biology:
      "The corpus luteum secretes progesterone (~14 days) to stabilize the uterine lining. In the final days, falling progesterone & estrogen can trigger PMS, cravings, or lower energy.",
    habitGuidance:
      "Pace yourself with steady moderate habits, magnesium & complex carbs, earlier wind-downs, and extra compassion.",
    cardBg: "bg-[#E2D6FA] dark:bg-[#2A223D]",
    badgeColor: "bg-violet-600 text-white",
    accentHex: "#7C3AED",
  },
};

export interface CycleSnapshot {
  cycleDay: number;
  cycleLength: number;
  periodLength: number;
  ovulationDay: number;
  fertileStartDay: number;
  fertileEndDay: number;
  phase: PhaseInfo;
  fertilityLevel: "Low" | "High (Fertile Window)" | "Peak (Ovulation Day)";
  nextPeriodDate: Date;
  daysUntilNextPeriod: number;
  isPeriodDay: boolean;
  variabilityDays: number;
  regularityLabel: "Regular" | "Slightly Variable" | "Variable" | "Estimating";
  predictedStarts: Date[];
}

/**
 * Computes rolling average cycle length and variability from logged period start dates.
 */
export function computeRollingCycleStats(
  periodStarts: string[],
  fallbackCycleLength: number,
): {
  effectiveCycleLength: number;
  variabilityDays: number;
  regularityLabel: CycleSnapshot["regularityLabel"];
  latestStart: string | null;
} {
  const uniqueSorted = Array.from(new Set(periodStarts)).sort();
  if (uniqueSorted.length === 0) {
    return {
      effectiveCycleLength: Math.min(45, Math.max(21, fallbackCycleLength || 28)),
      variabilityDays: 0,
      regularityLabel: "Estimating",
      latestStart: null,
    };
  }

  const latestStart = uniqueSorted[uniqueSorted.length - 1];
  const intervals: number[] = [];

  for (let i = 1; i < uniqueSorted.length; i++) {
    const prev = parseISO(uniqueSorted[i - 1]);
    const curr = parseISO(uniqueSorted[i]);
    const diff = differenceInDays(curr, prev);
    // Filter clinical outliers (missed logs or double-logging within same bleed)
    if (diff >= 18 && diff <= 60) {
      intervals.push(diff);
    }
  }

  if (intervals.length === 0) {
    return {
      effectiveCycleLength: Math.min(45, Math.max(21, fallbackCycleLength || 28)),
      variabilityDays: 0,
      regularityLabel: "Estimating",
      latestStart,
    };
  }

  // Rolling average of last 6 cycles
  const recent = intervals.slice(-6);
  const avg = Math.round(recent.reduce((a, b) => a + b, 0) / recent.length);
  const minInt = Math.min(...recent);
  const maxInt = Math.max(...recent);
  const variabilityDays = maxInt - minInt;

  // FIGO/ACOG adult cycle regularity threshold: <= 7–9 days variation
  let regularityLabel: CycleSnapshot["regularityLabel"] = "Regular";
  if (variabilityDays > 9) regularityLabel = "Variable";
  else if (variabilityDays > 5) regularityLabel = "Slightly Variable";

  return {
    effectiveCycleLength: avg,
    variabilityDays,
    regularityLabel,
    latestStart,
  };
}

/**
 * Computes the complete physiological snapshot for a given date.
 */
export function calculateCycleSnapshot(
  profile: CycleProfile,
  referenceDate: Date = new Date(),
): CycleSnapshot {
  const today = startOfDay(referenceDate);
  const starts =
    profile.periodStarts && profile.periodStarts.length > 0
      ? profile.periodStarts
      : profile.lastPeriodStart
        ? [profile.lastPeriodStart]
        : [format(today, "yyyy-MM-dd")];

  const {
    effectiveCycleLength,
    variabilityDays,
    regularityLabel,
    latestStart,
  } = computeRollingCycleStats(starts, profile.averageCycleLength);

  const periodLength = Math.min(10, Math.max(2, profile.averagePeriodLength || 5));
  const anchorStart = startOfDay(parseISO(latestStart || profile.lastPeriodStart));

  const rawDiff = differenceInDays(today, anchorStart);
  // 1-indexed cycle day (handles dates slightly before anchor or past predicted next start gracefully)
  const cycleDay =
    rawDiff >= 0
      ? (rawDiff % effectiveCycleLength) + 1
      : ((rawDiff % effectiveCycleLength) + effectiveCycleLength) %
          effectiveCycleLength +
        1;

  // Clinical luteal phase constant (~14 days before next period)
  const ovulationDay = Math.max(periodLength + 1, effectiveCycleLength - 14);
  const fertileStartDay = Math.max(periodLength + 1, ovulationDay - 5);
  const fertileEndDay = Math.min(effectiveCycleLength, ovulationDay + 1);

  let phaseId: CyclePhaseId;
  if (cycleDay <= periodLength) {
    phaseId = "menstrual";
  } else if (cycleDay >= fertileStartDay && cycleDay <= fertileEndDay) {
    phaseId = "ovulation";
  } else if (cycleDay < fertileStartDay) {
    phaseId = "follicular";
  } else {
    phaseId = "luteal";
  }

  let fertilityLevel: CycleSnapshot["fertilityLevel"] = "Low";
  if (cycleDay === ovulationDay) {
    fertilityLevel = "Peak (Ovulation Day)";
  } else if (cycleDay >= fertileStartDay && cycleDay <= fertileEndDay) {
    fertilityLevel = "High (Fertile Window)";
  }

  const cyclesElapsed =
    rawDiff >= 0 ? Math.floor(rawDiff / effectiveCycleLength) : 0;
  const currentCycleStart = addDays(
    anchorStart,
    cyclesElapsed * effectiveCycleLength,
  );
  const nextPeriodDate = addDays(currentCycleStart, effectiveCycleLength);
  const daysUntilNextPeriod = Math.max(0, differenceInDays(nextPeriodDate, today));

  const predictedStarts = [1, 2, 3].map((n) =>
    addDays(currentCycleStart, n * effectiveCycleLength),
  );

  return {
    cycleDay,
    cycleLength: effectiveCycleLength,
    periodLength,
    ovulationDay,
    fertileStartDay,
    fertileEndDay,
    phase: CYCLE_PHASES[phaseId],
    fertilityLevel,
    nextPeriodDate,
    daysUntilNextPeriod,
    isPeriodDay: cycleDay <= periodLength,
    variabilityDays,
    regularityLabel,
    predictedStarts,
  };
}

export type DayCycleStatus =
  | "logged-period"
  | "predicted-period"
  | "ovulation"
  | "fertile"
  | "normal";

/**
 * Classifies any calendar day for rendering on the Cycle Calendar.
 */
export function getDayCycleStatus(
  day: Date,
  profile: CycleProfile,
  dailyLogsMap: Map<string, CycleDailyLog>,
): DayCycleStatus {
  const ds = format(day, "yyyy-MM-dd");
  const log = dailyLogsMap.get(ds);
  if (log && log.flow && log.flow !== "none") {
    return "logged-period";
  }

  const starts =
    profile.periodStarts && profile.periodStarts.length > 0
      ? profile.periodStarts
      : profile.lastPeriodStart
        ? [profile.lastPeriodStart]
        : [];

  if (starts.length === 0) return "normal";

  const { effectiveCycleLength, latestStart } = computeRollingCycleStats(
    starts,
    profile.averageCycleLength,
  );
  const periodLength = Math.min(10, Math.max(2, profile.averagePeriodLength || 5));

  // Check if within any logged period start window
  for (const s of starts) {
    const startD = startOfDay(parseISO(s));
    const diff = differenceInDays(startOfDay(day), startD);
    if (diff >= 0 && diff < periodLength) {
      return "logged-period";
    }
  }

  // Project forward from latest start for predicted period / fertile / ovulation
  const anchor = startOfDay(parseISO(latestStart || starts[starts.length - 1]));
  const diffFromAnchor = differenceInDays(startOfDay(day), anchor);
  if (diffFromAnchor < 0) return "normal";

  const modDay = (diffFromAnchor % effectiveCycleLength) + 1;
  const ovulationDay = Math.max(periodLength + 1, effectiveCycleLength - 14);
  const fertileStart = Math.max(periodLength + 1, ovulationDay - 5);
  const fertileEnd = Math.min(effectiveCycleLength, ovulationDay + 1);

  if (diffFromAnchor >= effectiveCycleLength && modDay <= periodLength) {
    return "predicted-period";
  }
  if (modDay === ovulationDay) return "ovulation";
  if (modDay >= fertileStart && modDay <= fertileEnd) return "fertile";
  return "normal";
}

export const SYMPTOM_OPTIONS = [
  "Cramps",
  "Bloating",
  "Fatigue",
  "Headache",
  "Backache",
  "Tender Breasts",
  "Cravings",
  "Acne",
  "High Energy",
  "Clear Mind",
];

export const MOOD_OPTIONS = [
  { id: "Calm", emoji: "😌" },
  { id: "Happy", emoji: "😊" },
  { id: "Energized", emoji: "⚡" },
  { id: "Sensitive", emoji: "🥺" },
  { id: "Anxious", emoji: "😰" },
  { id: "Irritable", emoji: "😤" },
];
