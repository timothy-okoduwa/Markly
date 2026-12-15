// components/ui/custom-pickers.tsx
"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  Check,
  Minus,
  Plus,
} from "lucide-react";
import {
  format,
  parseISO,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
  isSameDay,
  isAfter,
  startOfDay,
} from "date-fns";
import { cn } from "@/lib/utils";
import { SPRING_SNAPPY } from "@/components/motion/primitives";

/* ============================================================
   CustomSelect — Replaces native HTML <select>
   ============================================================ */
export interface CustomSelectOption<T extends string | number = string> {
  value: T;
  label: string;
}

export function CustomSelect<T extends string | number>({
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: {
  value: T;
  onChange: (val: T) => void;
  options: CustomSelectOption<T>[];
  ariaLabel?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const current = options.find((o) => o.value === value);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 rounded-2xl bg-muted/70 hover:bg-muted text-foreground px-3.5 py-2 text-xs font-bold border border-border/60 transition active:scale-[0.98]"
      >
        <span className="truncate">{current?.label ?? String(value)}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={SPRING_SNAPPY}
            className="absolute right-0 z-50 mt-1.5 min-w-[140px] max-h-52 overflow-y-auto rounded-2xl bg-card text-card-foreground border border-border shadow-xl p-1.5"
          >
            {options.map((opt) => {
              const selected = opt.value === value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-left transition",
                    selected
                      ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                      : "text-card-foreground hover:bg-muted",
                  )}
                >
                  <span>{opt.label}</span>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ============================================================
   CustomDatePicker — Replaces native HTML <input type="date">
   ============================================================ */
const MINI_WEEKDAYS = [
  { key: "s1", l: "S" },
  { key: "m", l: "M" },
  { key: "t1", l: "T" },
  { key: "w", l: "W" },
  { key: "t2", l: "T" },
  { key: "f", l: "F" },
  { key: "s2", l: "S" },
];

export function CustomDatePicker({
  value,
  onChange,
  maxDate,
  ariaLabel,
  className,
}: {
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
  maxDate?: Date;
  ariaLabel?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedDate = useMemo(() => {
    try {
      return startOfDay(parseISO(value));
    } catch {
      return startOfDay(new Date());
    }
  }, [value]);

  const [viewMonth, setViewMonth] = useState<Date>(selectedDate);

  useEffect(() => {
    setViewMonth(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfMonth(viewMonth),
        end: endOfMonth(viewMonth),
      }),
    [viewMonth],
  );
  const blanks = getDay(startOfMonth(viewMonth));

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={ariaLabel || "Select date"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-2xl bg-muted/70 hover:bg-muted text-foreground px-3.5 py-2 text-xs font-bold border border-border/60 transition active:scale-[0.98]"
      >
        <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
        <span>{format(selectedDate, "MMM d, yyyy")}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={SPRING_SNAPPY}
            className="absolute right-0 z-50 mt-1.5 w-[264px] rounded-[24px] bg-card text-card-foreground border border-border shadow-2xl p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setViewMonth((m) => subMonths(m, 1))}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-muted/70 text-foreground"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs font-bold">
                {format(viewMonth, "MMMM yyyy")}
              </span>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setViewMonth((m) => addMonths(m, 1))}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-muted/70 text-foreground"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {MINI_WEEKDAYS.map((w) => (
                <span
                  key={w.key}
                  className="text-[10px] font-semibold text-muted-foreground"
                >
                  {w.l}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: blanks }).map((_, i) => (
                <div key={`b-${i}`} />
              ))}
              {days.map((d) => {
                const disabled = maxDate
                  ? isAfter(startOfDay(d), startOfDay(maxDate))
                  : false;
                const active = isSameDay(d, selectedDate);
                return (
                  <button
                    key={format(d, "yyyy-MM-dd")}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      onChange(format(d, "yyyy-MM-dd"));
                      setOpen(false);
                    }}
                    className={cn(
                      "h-8 w-8 rounded-xl text-[11px] font-semibold transition",
                      active
                        ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                        : "text-card-foreground hover:bg-muted",
                      disabled && "opacity-30 cursor-not-allowed",
                    )}
                  >
                    {format(d, "d")}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ============================================================
   CustomTimePicker — Replaces native HTML <input type="time">
   ============================================================ */
export function CustomTimePicker({
  value,
  onChange,
  ariaLabel,
  className,
}: {
  value: string; // "HH:mm"
  onChange: (timeStr: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [h24, m] = (value || "08:00").split(":").map((n) => Number(n) || 0);
  const isPM = h24 >= 12;
  const h12 = h24 % 12 || 12;

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const emitTime = (nextH12: number, nextM: number, nextPM: boolean) => {
    let hour24 = nextH12 % 12;
    if (nextPM) hour24 += 12;
    onChange(
      `${String(hour24).padStart(2, "0")}:${String(nextM).padStart(2, "0")}`,
    );
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={ariaLabel || "Select time"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-2xl bg-background hover:bg-muted text-foreground px-3.5 py-2 text-xs font-bold border border-border transition active:scale-[0.98]"
      >
        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
        <span>
          {h12}:{String(m).padStart(2, "0")} {isPM ? "PM" : "AM"}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={SPRING_SNAPPY}
            className="absolute right-0 z-50 mt-1.5 w-[236px] rounded-[24px] bg-card text-card-foreground border border-border shadow-2xl p-3.5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              {/* Hour stepper */}
              <div className="flex flex-col items-center gap-1 flex-1">
                <span className="text-[10px] font-semibold text-muted-foreground">
                  Hour
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Decrease hour"
                    onClick={() => emitTime(h12 === 1 ? 12 : h12 - 1, m, isPM)}
                    className="flex h-7 w-7 items-center justify-center rounded-xl bg-muted text-foreground"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold">
                    {h12}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase hour"
                    onClick={() => emitTime(h12 === 12 ? 1 : h12 + 1, m, isPM)}
                    className="flex h-7 w-7 items-center justify-center rounded-xl bg-muted text-foreground"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Minute quick pills */}
              <div className="flex flex-col items-center gap-1">
                <span className="text-[10px] font-semibold text-muted-foreground">
                  Period
                </span>
                <div className="flex rounded-xl bg-muted p-0.5">
                  {(["AM", "PM"] as const).map((p) => {
                    const active = (p === "PM") === isPM;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => emitTime(h12, m, p === "PM")}
                        className={cn(
                          "rounded-lg px-2 py-1 text-[11px] font-bold transition",
                          active
                            ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                            : "text-muted-foreground",
                        )}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Custom Minute Stepper + Direct Input */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
              <span className="text-[10px] font-semibold text-muted-foreground">
                Minute
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Decrease minute"
                  onClick={() => emitTime(h12, m === 0 ? 59 : m - 1, isPM)}
                  className="flex h-7 w-7 items-center justify-center rounded-xl bg-muted text-foreground"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <input
                  type="number"
                  min={0}
                  max={59}
                  aria-label="Custom minute"
                  value={String(m).padStart(2, "0")}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (!Number.isNaN(parsed)) {
                      const clamped = Math.max(0, Math.min(59, parsed));
                      emitTime(h12, clamped, isPM);
                    }
                  }}
                  className="w-10 h-7 rounded-xl bg-muted/70 text-center text-xs font-bold text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  aria-label="Increase minute"
                  onClick={() => emitTime(h12, m === 59 ? 0 : m + 1, isPM)}
                  className="flex h-7 w-7 items-center justify-center rounded-xl bg-muted text-foreground"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {[0, 15, 30, 45].map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => {
                    emitTime(h12, min, isPM);
                    setOpen(false);
                  }}
                  className={cn(
                    "rounded-xl py-1.5 text-xs font-bold transition",
                    m === min
                      ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518]"
                      : "bg-muted/70 text-foreground hover:bg-muted",
                  )}
                >
                  :{String(min).padStart(2, "0")}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ============================================================
   CustomNumberStepper — Tactile -/+ pill stepper
   ============================================================ */
export function CustomNumberStepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  ariaLabel,
}: {
  value: number;
  onChange: (val: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      aria-label={ariaLabel}
      className="flex items-center justify-between gap-2 rounded-2xl bg-muted/70 px-2 py-1.5 border border-border/60"
    >
      <button
        type="button"
        aria-label={`Decrease ${ariaLabel || "value"}`}
        onClick={() => onChange(Math.max(min, value - step))}
        className="flex h-8 w-8 items-center justify-center rounded-xl bg-card text-card-foreground shadow-xs active:scale-90 transition"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="text-sm font-bold text-foreground min-w-[64px] text-center">
        {value}
        {unit ? (
          <span className="text-xs font-semibold text-muted-foreground ml-1">
            {unit}
          </span>
        ) : null}
      </span>
      <button
        type="button"
        aria-label={`Increase ${ariaLabel || "value"}`}
        onClick={() => onChange(Math.min(max, value + step))}
        className="flex h-8 w-8 items-center justify-center rounded-xl bg-card text-card-foreground shadow-xs active:scale-90 transition"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
