// app/(protected)/onboarding/page.tsx
"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  useUserPrefs,
  UserGender,
  CompanionTone,
} from "@/hooks/use-user-prefs";
import { useAuth } from "@/hooks/use-auth";
import { usePWA } from "@/hooks/use-pwa";
import { setDocument } from "@/lib/firebase/firestore";
import {
  SPRING_GENTLE,
  SPRING_SNAPPY,
  SPRING_BOUNCY,
} from "@/components/motion/primitives";
import { ConfettiBurst } from "@/components/motion/confetti-burst";
import {
  CustomDatePicker,
  CustomSelect,
} from "@/components/ui/custom-pickers";
import {
  ChevronLeft,
  ChevronRight,
  Dices,
  Sun,
  Sunset,
  Moon,
  Lightbulb,
  Check,
  Minus,
  Plus,
  Heart,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, subDays } from "date-fns";

const GENDER_OPTIONS: {
  id: UserGender;
  label: string;
  emoji: string;
}[] = [
  { id: "female", label: "Female", emoji: "🌸" },
  { id: "male", label: "Male", emoji: "⚡" },
  { id: "non-binary", label: "Non-binary", emoji: "✨" },
  { id: "prefer-not-to-say", label: "Prefer not to say", emoji: "🌿" },
];

const COMPANION_NAMES = [
  "Momo",
  "Lumi",
  "Pip",
  "Nori",
  "Kiko",
  "Bibi",
  "Milo",
  "Pebble",
  "Yuzu",
  "Sora",
];

const TONE_OPTIONS: {
  id: CompanionTone;
  label: string;
  mascot: string;
  preview: string;
  circleBg: string;
}[] = [
  {
    id: "cheerleader",
    label: "Cheerleader",
    mascot: "/mascot-happy.png",
    preview: "YES!! You crushed it today — unstoppable energy! 🔥",
    circleBg: "bg-[#D8EAE8] dark:bg-[#1C2F2E]",
  },
  {
    id: "gentle",
    label: "Gentle & kind",
    mascot: "/mascot.png",
    preview: "You showed up again today. That's the whole thing.",
    circleBg: "bg-[#EDE0E8] dark:bg-[#32222E]",
  },
  {
    id: "straight",
    label: "Straight talker",
    mascot: "/mascot-thinking.png",
    preview: "One habit left. Lock it in and keep the streak alive.",
    circleBg: "bg-[#DCEBF8] dark:bg-[#1E2B3A]",
  },
  {
    id: "mindful",
    label: "Mindful guide",
    mascot: "/mascot-sleepy.png",
    preview: "Take a breath. Small calm steps shape who you become.",
    circleBg: "bg-[#EFE9DB] dark:bg-[#2E2A20]",
  },
];

const REMINDER_SLOTS = [
  {
    id: "morning" as const,
    label: "In the morning",
    icon: Sun,
    color: "text-amber-500",
  },
  {
    id: "afternoon" as const,
    label: "Midday check-in",
    icon: Sunset,
    color: "text-orange-500",
  },
  {
    id: "evening" as const,
    label: "Evening wind-down",
    icon: Moon,
    color: "text-violet-500",
  },
];

const CYCLE_DAY_OPTIONS = Array.from({ length: 20 }, (_, i) => ({
  value: 21 + i,
  label: `${21 + i} days`,
}));

const PERIOD_DAY_OPTIONS = [2, 3, 4, 5, 6, 7, 8].map((d) => ({
  value: d,
  label: `${d} days`,
}));

type StepId =
  | "welcome"
  | "name"
  | "gender"
  | "height"
  | "weight"
  | "goal"
  | "reveal-box"
  | "meet-pet"
  | "name-pet"
  | "tone"
  | "cycle-ask"
  | "cycle-date"
  | "reminder-intro"
  | "reminder-pick"
  | "ready";

export default function OnboardingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { prefs, updatePrefs } = useUserPrefs();
  const { subscribeToPush } = usePWA(user?.uid);

  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  const [preferredName, setPreferredName] = useState(
    prefs.preferredName || user?.displayName?.split(" ")[0] || "",
  );
  const nameTouchedRef = useRef(false);

  // Prefill with Google display name if available and user hasn't manually edited yet
  useEffect(() => {
    if (nameTouchedRef.current) return;
    const googleFirst = user?.displayName?.split(" ")[0] || "";
    const best = prefs.preferredName || googleFirst;
    if (best && !preferredName) {
      setPreferredName(best);
    }
  }, [prefs.preferredName, user?.displayName, preferredName]);
  const [gender, setGender] = useState<UserGender | null>(null);
  const [heightCm, setHeightCm] = useState(prefs.heightCm || 168);
  const [heightUnit, setHeightUnit] = useState<"cm" | "ft">("cm");
  const [weightKg, setWeightKg] = useState(prefs.weightKg || 65);
  const [weightUnit, setWeightUnit] = useState<"kg" | "lbs">("kg");
  const [mainGoal, setMainGoal] = useState<string | null>(null);
  const [companionName, setCompanionName] = useState(
    prefs.companionName || "Momo",
  );
  const [companionTone, setCompanionTone] = useState<CompanionTone>("gentle");
  const [toneTouched, setToneTouched] = useState(false);

  const [cycleEnabled, setCycleEnabled] = useState<boolean>(false);
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);
  const [lastPeriodStart, setLastPeriodStart] = useState(
    format(subDays(new Date(), 10), "yyyy-MM-dd"),
  );
  const [reminderSlot, setReminderSlot] = useState<
    "morning" | "afternoon" | "evening" | "none"
  >("morning");

  const [celebrating, setCelebrating] = useState(false);
  const [celebrateMsg, setCelebrateMsg] = useState("Well done! ✨");
  const [finishing, setFinishing] = useState(false);

  const steps: StepId[] = useMemo(() => {
    const list: StepId[] = [
      "welcome",
      "name",
      "gender",
      "height",
      "weight",
      "goal",
      "reveal-box",
      "meet-pet",
      "name-pet",
      "tone",
    ];
    if (gender !== "male") {
      list.push("cycle-ask");
      if (cycleEnabled) {
        list.push("cycle-date");
      }
    }
    list.push("reminder-intro", "reminder-pick", "ready");
    return list;
  }, [gender, cycleEnabled]);

  const currentStep = steps[Math.min(stepIndex, steps.length - 1)];
  const progressPct = Math.round(((stepIndex + 1) / steps.length) * 100);

  // Strict step validation — Next is disabled until required fields are filled/selected!
  const canProceed = useMemo(() => {
    if (celebrating) return false;
    if (currentStep === "name") return preferredName.trim().length > 0;
    if (currentStep === "gender") return gender !== null;
    if (currentStep === "goal") return mainGoal !== null;
    if (currentStep === "name-pet") return companionName.trim().length > 0;
    return true;
  }, [celebrating, currentStep, preferredName, gender, mainGoal, companionName]);

  const goals = useMemo(() => {
    const list = [
      { id: "Build daily consistency", label: "Build daily consistency", emoji: "🌱" },
      { id: "Boost health & energy", label: "Boost health & energy", emoji: "⚡" },
      { id: "Calm mind & better sleep", label: "Calm mind & better sleep", emoji: "🌙" },
    ];
    if (gender !== "male") {
      list.push({
        id: "Track habits & cycle together",
        label: "Track habits & cycle together",
        emoji: "🌸",
      });
    } else {
      list.push({
        id: "Build strength & discipline",
        label: "Build strength & discipline",
        emoji: "💪",
      });
    }
    return list;
  }, [gender]);

  const selectedToneObj =
    TONE_OPTIONS.find((t) => t.id === companionTone) || TONE_OPTIONS[1];

  const triggerCelebration = (msg: string, onDone: () => void) => {
    setCelebrateMsg(msg);
    setCelebrating(true);
    setTimeout(() => {
      setCelebrating(false);
      onDone();
    }, 760);
  };

  const advance = (celebrateText?: string) => {
    if (!canProceed) return;
    const doNext = () => {
      setDirection(1);
      setStepIndex((s) => Math.min(steps.length - 1, s + 1));
    };
    if (celebrateText) {
      triggerCelebration(celebrateText, doNext);
    } else {
      doNext();
    }
  };

  const goBack = () => {
    setDirection(-1);
    setStepIndex((s) => Math.max(0, s - 1));
  };

  const randomizeName = () => {
    const others = COMPANION_NAMES.filter((n) => n !== companionName);
    const pick = others[Math.floor(Math.random() * others.length)];
    setCompanionName(pick);
  };

  const handleFinish = async () => {
    setFinishing(true);
    const resolvedGender: UserGender = gender || "prefer-not-to-say";
    const finalCycleEnabled = resolvedGender === "male" ? false : cycleEnabled;
    try {
      await updatePrefs({
        onboardingCompleted: true,
        preferredName:
          preferredName.trim() || user?.displayName?.split(" ")[0] || "Friend",
        gender: resolvedGender,
        heightCm,
        weightKg,
        companionName: companionName.trim() || "Momo",
        companionTone,
        mainGoal: mainGoal || "Build daily consistency",
        reminderSlot,
        cycleTrackingEnabled: finalCycleEnabled,
      });

      if (finalCycleEnabled && user) {
        await setDocument("cycleProfiles", user.uid, {
          userId: user.uid,
          averageCycleLength: cycleLength,
          averagePeriodLength: periodLength,
          lastPeriodStart,
          periodStarts: [lastPeriodStart],
          reminderBeforePeriod: true,
          heightCm,
          weightKg,
        }).catch(() => {});
      }

      if (reminderSlot !== "none") {
        await subscribeToPush().catch(() => {});
      }

      triggerCelebration("Welcome to Markly! 🎉", () => {
        router.replace("/dashboard");
      });
    } finally {
      setFinishing(false);
    }
  };

  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 36 : -36,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: SPRING_GENTLE,
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -36 : 36,
      opacity: 0,
      transition: { duration: 0.15 },
    }),
  };

  const feet = Math.floor(heightCm / 30.48);
  const inches = Math.round((heightCm % 30.48) / 2.54);
  const lbs = Math.round(weightKg * 2.20462);

  return (
    <div className="min-h-[88dvh] flex flex-col justify-between py-2">
      <ConfettiBurst
        active={celebrating}
        message={celebrateMsg}
        mascotSrc="/mascot-happy.png"
      />

      {/* Minimal Top Bar */}
      <div className="flex items-center justify-between gap-4 pb-2">
        {stepIndex > 0 ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={goBack}
            aria-label="Previous step"
            className="flex h-10 w-10 items-center justify-center rounded-full text-foreground hover:bg-muted/60 transition"
          >
            <ChevronLeft className="h-6 w-6" />
          </motion.button>
        ) : (
          <div className="w-10" />
        )}

        <div className="flex-1 max-w-[160px] h-1.5 rounded-full bg-muted overflow-hidden">
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={SPRING_SNAPPY}
            className="h-full rounded-full bg-[#111518] dark:bg-[#E2D6FA]"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined" && user) {
              window.sessionStorage.setItem(
                `markly-onboarding-skipped:${user.uid}`,
                "1",
              );
            }
            router.replace("/dashboard");
          }}
          className="text-xs font-bold text-muted-foreground hover:text-foreground px-2 py-1"
        >
          Skip
        </button>
      </div>

      {/* Single Focused Step Area */}
      <div className="relative z-20 flex-1 flex flex-col justify-center py-6">
        <AnimatePresence mode="wait" custom={direction}>
          {/* 1. WELCOME */}
          {currentStep === "welcome" && (
            <motion.div
              key="welcome"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col items-center text-center gap-8"
            >
              <motion.img
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
                src="/mascot.png"
                alt="Markly mascot"
                className="h-44 w-44 object-contain drop-shadow-[0_18px_28px_rgba(155,123,247,0.28)]"
              />

              <div className="flex flex-col gap-3 max-w-[300px]">
                <h1 className="text-4xl leading-[1.08] font-bold tracking-tight text-foreground">
                  Build habits
                  <br />
                  that actually
                  <br />
                  stick
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  A calm, personal habit tracker built around your rhythm.
                </p>
              </div>
            </motion.div>
          )}

          {/* 2. NAME ONLY */}
          {currentStep === "name" && (
            <motion.div
              key="name"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col items-center text-center gap-10"
            >
              <motion.img
                animate={{ rotate: [-2, 2, -2] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                src="/mascot-thinking.png"
                alt="Curious mascot"
                className="h-36 w-36 object-contain drop-shadow-[0_16px_24px_rgba(155,123,247,0.24)]"
              />

              <div className="flex flex-col gap-4 w-full max-w-[300px]">
                <p className="text-base font-semibold text-muted-foreground">
                  What should we call you?
                </p>
                <input
                  type="text"
                  autoFocus
                  placeholder="Type your name"
                  value={preferredName}
                  onChange={(e) => {
                    nameTouchedRef.current = true;
                    setPreferredName(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && canProceed) {
                      advance(`Nice to meet you, ${preferredName.trim()}! ✨`);
                    }
                  }}
                  maxLength={24}
                  aria-label="Your first name"
                  className="w-full text-center text-4xl font-bold tracking-tight bg-transparent border-b-2 border-foreground/20 focus:border-foreground outline-none pb-3 text-foreground placeholder:text-muted-foreground/35"
                />
              </div>
            </motion.div>
          )}

          {/* 3. GENDER ONLY */}
          {currentStep === "gender" && (
            <motion.div
              key="gender"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col gap-9"
            >
              <h1 className="text-3xl leading-[1.15] font-bold tracking-tight text-center text-foreground">
                What is your
                <br />
                gender?
              </h1>

              <div className="flex flex-col gap-3.5">
                {GENDER_OPTIONS.map((g) => {
                  const selected = gender === g.id;
                  return (
                    <motion.button
                      key={g.id}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setGender(g.id);
                        if (g.id === "male") setCycleEnabled(false);
                        if (g.id === "female") setCycleEnabled(true);
                      }}
                      className={cn(
                        "w-full flex items-center gap-4 rounded-[24px] px-5 py-4 text-left transition-all",
                        selected
                          ? "bg-[#E2D6FA]/65 dark:bg-[#2A223D] ring-2 ring-[#111518] dark:ring-[#E2D6FA]"
                          : "bg-card border border-border/80 hover:bg-muted/40",
                      )}
                    >
                      <span className="text-2xl">{g.emoji}</span>
                      <span className="text-base font-bold text-foreground flex-1">
                        {g.label}
                      </span>
                      <span
                        className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full transition",
                          selected
                            ? "bg-emerald-500 text-white"
                            : "bg-muted",
                        )}
                      >
                        {selected && (
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        )}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* 4. HEIGHT ONLY (Sleek Apple-style Unit Toggle + Interactive Ruler Slider) */}
          {currentStep === "height" && (
            <motion.div
              key="height"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col items-center text-center gap-8"
            >
              <h1 className="text-3xl leading-[1.15] font-bold tracking-tight text-foreground">
                How tall
                <br />
                are you?
              </h1>

              {/* Unit Toggle */}
              <div className="inline-flex rounded-full bg-card border border-border p-1">
                {(["cm", "ft"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setHeightUnit(u)}
                    className={cn(
                      "rounded-full px-5 py-1.5 text-xs font-bold uppercase transition",
                      heightUnit === u
                        ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                        : "text-muted-foreground",
                    )}
                  >
                    {u}
                  </button>
                ))}
              </div>

              {/* Clean Giant Readout */}
              <div className="rounded-[32px] bg-card border border-border px-8 py-7 w-full max-w-[340px] flex flex-col items-center gap-6 shadow-xs">
                <div className="flex items-baseline justify-center gap-2 tabular-nums">
                  {heightUnit === "cm" ? (
                    <>
                      <span className="text-6xl font-bold tracking-tight text-foreground">
                        {heightCm}
                      </span>
                      <span className="text-xl font-bold text-muted-foreground">
                        cm
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-6xl font-bold tracking-tight text-foreground">
                        {feet}&apos;{inches}&quot;
                      </span>
                      <span className="text-base font-bold text-muted-foreground">
                        ({heightCm} cm)
                      </span>
                    </>
                  )}
                </div>

                {/* Ruler Ticks + Smooth Slider */}
                <div className="w-full flex flex-col gap-3">
                  <div
                    aria-hidden="true"
                    className="flex items-end justify-between px-1 h-5 opacity-45"
                  >
                    {Array.from({ length: 21 }).map((_, i) => (
                      <span
                        key={i}
                        className={cn(
                          "w-0.5 rounded-full bg-foreground",
                          i % 5 === 0 ? "h-5" : "h-2.5",
                        )}
                      />
                    ))}
                  </div>
                  <input
                    type="range"
                    min={130}
                    max={220}
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    aria-label="Height slider"
                    className="w-full accent-[#111518] dark:accent-[#E2D6FA] h-2 rounded-full cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                    <span>130 cm</span>
                    <span>175 cm</span>
                    <span>220 cm</span>
                  </div>
                </div>

                {/* Fine-tune - / + */}
                <div className="flex items-center gap-4">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    aria-label="Decrease height"
                    onClick={() => setHeightCm((h) => Math.max(130, h - 1))}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-foreground"
                  >
                    <Minus className="h-4 w-4" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    aria-label="Increase height"
                    onClick={() => setHeightCm((h) => Math.min(220, h + 1))}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-foreground"
                  >
                    <Plus className="h-4 w-4" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}

          {/* 5. WEIGHT ONLY (Sleek Apple-style Unit Toggle + Interactive Ruler Slider) */}
          {currentStep === "weight" && (
            <motion.div
              key="weight"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col items-center text-center gap-8"
            >
              <h1 className="text-3xl leading-[1.15] font-bold tracking-tight text-foreground">
                What is your
                <br />
                current weight?
              </h1>

              {/* Unit Toggle */}
              <div className="inline-flex rounded-full bg-card border border-border p-1">
                {(["kg", "lbs"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setWeightUnit(u)}
                    className={cn(
                      "rounded-full px-5 py-1.5 text-xs font-bold uppercase transition",
                      weightUnit === u
                        ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                        : "text-muted-foreground",
                    )}
                  >
                    {u}
                  </button>
                ))}
              </div>

              <div className="rounded-[32px] bg-card border border-border px-8 py-7 w-full max-w-[340px] flex flex-col items-center gap-6 shadow-xs">
                <div className="flex items-baseline justify-center gap-2 tabular-nums">
                  {weightUnit === "kg" ? (
                    <>
                      <span className="text-6xl font-bold tracking-tight text-foreground">
                        {weightKg}
                      </span>
                      <span className="text-xl font-bold text-muted-foreground">
                        kg
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-6xl font-bold tracking-tight text-foreground">
                        {lbs}
                      </span>
                      <span className="text-xl font-bold text-muted-foreground">
                        lbs
                      </span>
                    </>
                  )}
                </div>

                <div className="w-full flex flex-col gap-3">
                  <div
                    aria-hidden="true"
                    className="flex items-end justify-between px-1 h-5 opacity-45"
                  >
                    {Array.from({ length: 21 }).map((_, i) => (
                      <span
                        key={i}
                        className={cn(
                          "w-0.5 rounded-full bg-foreground",
                          i % 5 === 0 ? "h-5" : "h-2.5",
                        )}
                      />
                    ))}
                  </div>
                  <input
                    type="range"
                    min={35}
                    max={180}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    aria-label="Weight slider"
                    className="w-full accent-[#111518] dark:accent-[#E2D6FA] h-2 rounded-full cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                    <span>35 kg</span>
                    <span>105 kg</span>
                    <span>180 kg</span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    aria-label="Decrease weight"
                    onClick={() => setWeightKg((w) => Math.max(35, w - 1))}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-foreground"
                  >
                    <Minus className="h-4 w-4" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    aria-label="Increase weight"
                    onClick={() => setWeightKg((w) => Math.min(180, w + 1))}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-foreground"
                  >
                    <Plus className="h-4 w-4" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}

          {/* 6. MAIN GOAL ONLY */}
          {currentStep === "goal" && (
            <motion.div
              key="goal"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col gap-9"
            >
              <h1 className="text-3xl leading-[1.15] font-bold tracking-tight text-center text-foreground">
                What is your main
                <br />
                goal?
              </h1>

              <div className="flex flex-col gap-3.5">
                {goals.map((g) => {
                  const selected = mainGoal === g.id;
                  return (
                    <motion.button
                      key={g.id}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setMainGoal(g.id)}
                      className={cn(
                        "w-full flex items-center gap-4 rounded-[24px] px-5 py-4 text-left transition-all",
                        selected
                          ? "bg-[#D8EAE8]/75 dark:bg-[#1C2F2E] ring-2 ring-emerald-500"
                          : "bg-card border border-border/80 hover:bg-muted/40",
                      )}
                    >
                      <span className="text-2xl">{g.emoji}</span>
                      <span className="text-base font-bold text-foreground flex-1">
                        {g.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* 7. INTERACTIVE REVEAL */}
          {currentStep === "reveal-box" && (
            <motion.div
              key="reveal-box"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col items-center text-center gap-10"
            >
              <h1 className="text-3xl leading-[1.12] font-bold tracking-tight text-foreground">
                Open to see
                <br />
                who is there
              </h1>

              <motion.button
                type="button"
                onClick={() => advance("Surprise!! 🎉")}
                animate={{ rotate: [-2, 2, -2], y: [0, -6, 0] }}
                transition={{
                  duration: 2.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                whileTap={{ scale: 0.92 }}
                aria-label="Open companion surprise"
                className="relative flex h-52 w-52 items-center justify-center rounded-[48px] bg-[#E2D6FA] dark:bg-[#2A223D] shadow-xl border-2 border-white/80 dark:border-white/10"
              >
                <span className="text-[84px] select-none">🎁</span>
                <span className="absolute -top-3 -right-3 rounded-full bg-[#FBE79C] text-[#111518] px-3 py-1 text-xs font-bold shadow">
                  Tap me!
                </span>
              </motion.button>
            </motion.div>
          )}

          {/* 8. MEET YOUR COMPANION */}
          {currentStep === "meet-pet" && (
            <motion.div
              key="meet-pet"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col items-center text-center gap-10"
            >
              <h1 className="text-3xl leading-[1.12] font-bold tracking-tight text-foreground">
                This little buddy is
                <br />
                now your companion
              </h1>

              <motion.img
                initial={{ scale: 0.7, rotate: -8 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={SPRING_BOUNCY}
                src="/mascot-happy.png"
                alt="Your Markly companion"
                className="h-52 w-52 object-contain drop-shadow-[0_20px_30px_rgba(155,123,247,0.28)]"
              />
            </motion.div>
          )}

          {/* 9. NAME YOUR COMPANION */}
          {currentStep === "name-pet" && (
            <motion.div
              key="name-pet"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col items-center text-center gap-10"
            >
              <motion.img
                initial={{ x: 40, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={SPRING_BOUNCY}
                src="/mascot.png"
                alt="Companion peeking"
                className="h-36 w-36 object-contain drop-shadow-[0_16px_24px_rgba(155,123,247,0.24)]"
              />

              <div className="flex flex-col gap-4 w-full max-w-[280px]">
                <p className="text-base font-semibold text-muted-foreground">
                  Name your companion
                </p>
                <input
                  type="text"
                  autoFocus
                  placeholder="Companion name"
                  value={companionName}
                  onChange={(e) => setCompanionName(e.target.value)}
                  maxLength={18}
                  aria-label="Companion name"
                  className="w-full text-center text-4xl font-bold tracking-tight bg-transparent border-b-2 border-foreground/20 focus:border-foreground outline-none pb-3 text-foreground placeholder:text-muted-foreground/35"
                />
              </div>
            </motion.div>
          )}

          {/* 10. HOW SHOULD I TALK TO YOU? */}
          {currentStep === "tone" && (
            <motion.div
              key="tone"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col gap-7"
            >
              <div className="flex items-start gap-3">
                <img
                  src="/icon.svg"
                  alt={companionName}
                  className="h-12 w-12 rounded-2xl shrink-0 shadow-sm"
                />
                <motion.div
                  key={toneTouched ? companionTone : "prompt"}
                  initial={{ scale: 0.96, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={SPRING_SNAPPY}
                  className="flex-1 rounded-[24px] rounded-tl-md bg-card border border-border px-4 py-3.5 shadow-xs"
                >
                  <p className="text-base font-bold leading-snug text-foreground">
                    {toneTouched
                      ? selectedToneObj.preview
                      : "How should I talk to you?"}
                  </p>
                </motion.div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {TONE_OPTIONS.map((t) => {
                  const selected = companionTone === t.id && toneTouched;
                  return (
                    <motion.button
                      key={t.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        setCompanionTone(t.id);
                        setToneTouched(true);
                      }}
                      className={cn(
                        "relative flex flex-col items-center gap-3 rounded-[26px] bg-card p-4 transition-all",
                        selected
                          ? "ring-2 ring-emerald-500 shadow-sm"
                          : "border border-border/80 hover:bg-muted/30",
                      )}
                    >
                      {selected && (
                        <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </span>
                      )}
                      <div
                        className={cn(
                          "h-20 w-20 rounded-full p-2 flex items-center justify-center",
                          t.circleBg,
                        )}
                      >
                        <img
                          src={t.mascot}
                          alt={t.label}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <span className="text-sm font-bold text-foreground">
                        {t.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* 11. CYCLE ASK (Female / Non-binary only) */}
          {currentStep === "cycle-ask" && (
            <motion.div
              key="cycle-ask"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col gap-9"
            >
              <div className="flex flex-col items-center text-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE0E8] dark:bg-[#32222E] px-3.5 py-1 text-xs font-bold text-[#111518] dark:text-white">
                  <Heart className="h-3 w-3 text-rose-500 fill-rose-500" />
                  Dedicated Page
                </span>
                <h1 className="text-3xl leading-[1.15] font-bold tracking-tight text-foreground">
                  Track your cycle
                  <br />
                  &amp; period?
                </h1>
              </div>

              <div className="flex flex-col gap-3.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCycleEnabled(true)}
                  className={cn(
                    "w-full flex items-center gap-4 rounded-[24px] px-5 py-4 text-left transition-all",
                    cycleEnabled
                      ? "bg-[#EDE0E8] dark:bg-[#32222E] ring-2 ring-[#111518] dark:ring-[#E2D6FA]"
                      : "bg-card border border-border/80",
                  )}
                >
                  <span className="text-2xl">🌸</span>
                  <div className="flex-1">
                    <p className="text-base font-bold text-foreground">
                      Yes, enable Cycle Tracker
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Phases, fertile window &amp; symptom logs
                    </p>
                  </div>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCycleEnabled(false)}
                  className={cn(
                    "w-full flex items-center gap-4 rounded-[24px] px-5 py-4 text-left transition-all",
                    !cycleEnabled
                      ? "bg-[#E2D6FA]/60 dark:bg-[#2A223D] ring-2 ring-[#111518] dark:ring-[#E2D6FA]"
                      : "bg-card border border-border/80",
                  )}
                >
                  <span className="text-2xl">✨</span>
                  <div className="flex-1">
                    <p className="text-base font-bold text-foreground">
                      Not right now
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      You can turn it on anytime in Settings
                    </p>
                  </div>
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* 12. CYCLE DETAILS */}
          {currentStep === "cycle-date" && (
            <motion.div
              key="cycle-date"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col gap-8"
            >
              <h1 className="text-3xl leading-[1.15] font-bold tracking-tight text-center text-foreground">
                When did your last
                <br />
                period start?
              </h1>

              <div className="rounded-[28px] bg-card border border-border p-5 flex flex-col gap-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">
                    Last start date
                  </span>
                  <CustomDatePicker
                    value={lastPeriodStart}
                    onChange={setLastPeriodStart}
                    maxDate={new Date()}
                    ariaLabel="Last period start date"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">
                    Average cycle
                  </span>
                  <CustomSelect
                    value={cycleLength}
                    onChange={setCycleLength}
                    options={CYCLE_DAY_OPTIONS}
                    ariaLabel="Average cycle length"
                    className="w-32"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">
                    Period duration
                  </span>
                  <CustomSelect
                    value={periodLength}
                    onChange={setPeriodLength}
                    options={PERIOD_DAY_OPTIONS}
                    ariaLabel="Average period duration"
                    className="w-32"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* 13. REMINDER INTRO */}
          {currentStep === "reminder-intro" && (
            <motion.div
              key="reminder-intro"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col items-center text-center gap-8"
            >
              <h1 className="text-3xl leading-[1.12] font-bold tracking-tight text-foreground">
                We&apos;ll support you
                <br />
                to keep logging
              </h1>

              <motion.div
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ ...SPRING_GENTLE, delay: 0.1 }}
                className="w-full rounded-[24px] bg-card border border-border p-4 shadow-lg flex items-center gap-3.5 text-left"
              >
                <img
                  src="/icon.svg"
                  alt="Markly App Icon"
                  className="h-12 w-12 rounded-2xl shrink-0 shadow-xs"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground">
                    {companionName || "Momo"} · Markly
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Don&apos;t forget to score today&apos;s habits ✨
                  </p>
                </div>
              </motion.div>

              <motion.img
                animate={{ y: [0, -8, 0] }}
                transition={{
                  duration: 3.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                src="/mascot-cheer.png"
                alt="Supportive mascot"
                className="h-44 w-44 object-contain drop-shadow-[0_18px_28px_rgba(155,123,247,0.28)]"
              />
            </motion.div>
          )}

          {/* 14. WHEN WOULD YOU LIKE REMINDERS? */}
          {currentStep === "reminder-pick" && (
            <motion.div
              key="reminder-pick"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col gap-7"
            >
              <h1 className="text-3xl leading-[1.12] font-bold tracking-tight text-center text-foreground">
                When would you
                <br />
                like to receive
                <br />
                reminders?
              </h1>

              <div className="flex flex-col gap-3.5">
                {REMINDER_SLOTS.map((slot) => {
                  const Icon = slot.icon;
                  const active = reminderSlot === slot.id;
                  return (
                    <motion.button
                      key={slot.id}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setReminderSlot(slot.id)}
                      className={cn(
                        "w-full flex items-center justify-between gap-3 rounded-[24px] px-5 py-4 text-left transition-all",
                        active
                          ? "bg-[#D8EAE8]/75 dark:bg-[#1C2F2E] ring-2 ring-emerald-500"
                          : "bg-card border border-border/80 hover:bg-muted/40",
                      )}
                    >
                      <div className="flex items-center gap-3.5">
                        <Icon className={cn("h-6 w-6", slot.color)} />
                        <span className="text-base font-bold text-foreground">
                          {slot.label}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full",
                          active ? "bg-emerald-500 text-white" : "bg-muted",
                        )}
                      >
                        {active && (
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        )}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="rounded-[22px] bg-[#EFE9DB] dark:bg-[#2E2A20] px-4 py-3.5 flex items-center gap-3 text-xs text-[#111518] dark:text-zinc-200">
                <Lightbulb className="h-4 w-4 text-amber-600 shrink-0" />
                <span>
                  Reminders build consistent habits <strong>2× faster</strong>
                </span>
              </div>
            </motion.div>
          )}

          {/* 15. FINAL READY SCREEN */}
          {currentStep === "ready" && (
            <motion.div
              key="ready"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex flex-col items-center text-center gap-10"
            >
              <h1 className="text-3xl leading-[1.12] font-bold tracking-tight text-foreground">
                Now let&apos;s start
                <br />
                your habit
                <br />
                journey{preferredName ? `, ${preferredName}` : ""}!
              </h1>

              <motion.img
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={SPRING_BOUNCY}
                src="/mascot-cheer.png"
                alt={companionName}
                className="h-52 w-52 object-contain drop-shadow-[0_20px_30px_rgba(155,123,247,0.28)]"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom CTA Area */}
      <div className="relative z-10 pt-2 flex flex-col items-center gap-2.5">
        {currentStep === "name-pet" ? (
          <div className="w-full max-w-[300px] flex items-center justify-between gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9, rotate: 20 }}
              onClick={randomizeName}
              aria-label="Shuffle companion name"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-card border border-border shadow-sm text-foreground"
            >
              <Dices className="h-5 w-5" />
            </motion.button>
            <motion.button
              type="button"
              disabled={!canProceed}
              whileTap={{ scale: canProceed ? 0.96 : 1 }}
              onClick={() =>
                advance(`${companionName.trim()} loves that name! 💜`)
              }
              className="flex-1 flex items-center justify-center gap-1.5 rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] py-4 px-6 text-[15px] font-bold shadow-lg disabled:opacity-30 disabled:cursor-not-allowed transition-opacity"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </motion.button>
          </div>
        ) : currentStep === "reveal-box" ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => advance("Surprise!! 🎉")}
            className="w-full max-w-[200px] flex items-center justify-center rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] py-4 px-8 text-[15px] font-bold shadow-lg"
          >
            Open
          </motion.button>
        ) : currentStep === "ready" ? (
          <motion.button
            type="button"
            disabled={finishing || celebrating}
            whileTap={{ scale: 0.96 }}
            onClick={handleFinish}
            className="w-full max-w-[240px] flex items-center justify-center gap-1.5 rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] py-4 px-8 text-[15px] font-bold shadow-lg disabled:opacity-50"
          >
            <span>{finishing ? "Saving…" : "Let's go"}</span>
          </motion.button>
        ) : (
          <>
            {currentStep === "reminder-pick" && (
              <button
                type="button"
                onClick={() => {
                  setReminderSlot("none");
                  advance();
                }}
                className="text-xs font-bold text-muted-foreground hover:text-foreground py-1"
              >
                Set up later
              </button>
            )}
            <motion.button
              type="button"
              disabled={!canProceed}
              whileTap={{ scale: canProceed ? 0.96 : 1 }}
              onClick={() => {
                if (currentStep === "welcome") advance();
                else if (currentStep === "name")
                  advance(`Nice to meet you, ${preferredName.trim()}! ✨`);
                else if (currentStep === "gender") advance("Got it! 💜");
                else if (currentStep === "height") advance();
                else if (currentStep === "weight") advance("Awesome! 🌟");
                else if (currentStep === "goal") advance("Love that goal! 🎯");
                else if (currentStep === "meet-pet") advance();
                else if (currentStep === "tone")
                  advance(`${selectedToneObj.label} unlocked! ✨`);
                else if (currentStep === "cycle-ask") advance();
                else if (currentStep === "cycle-date")
                  advance("Cycle synced! 🌸");
                else if (currentStep === "reminder-intro") advance();
                else if (currentStep === "reminder-pick")
                  advance("Reminders ready! 🔔");
                else advance();
              }}
              className="w-full max-w-[230px] flex items-center justify-center gap-1.5 rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] py-4 px-8 text-[15px] font-bold shadow-lg disabled:opacity-30 disabled:cursor-not-allowed transition-opacity"
            >
              <span>
                {currentStep === "welcome"
                  ? "Get started"
                  : currentStep === "reminder-intro"
                    ? "Set up reminders"
                    : "Next"}
              </span>
              {currentStep !== "welcome" && (
                <ChevronRight className="h-4 w-4" />
              )}
            </motion.button>
          </>
        )}
      </div>
    </div>
  );
}
