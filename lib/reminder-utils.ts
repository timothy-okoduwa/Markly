// lib/reminder-utils.ts

export interface ReminderDueResult {
  due: boolean;
  /** Unique slot index for recurring reminders; null for once-daily */
  slotIndex: number | null;
}

/**
 * Parses "HH:mm" into total minutes from midnight (0..1439).
 */
export function parseTimeToMinutes(timeStr?: string | null): number | null {
  if (!timeStr) return null;
  const [h, m] = timeStr.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/**
 * Evaluates whether a habit reminder is due at `currentTotalMinutes` (0..1439).
 *
 * - Once-daily (`!intervalMinutes || intervalMinutes <= 0`):
 *   Due within `onceWindowMinutes` (e.g. 60 min on server cron, 15 min on client) after `reminderTime`.
 * - Recurring (`intervalMinutes >= 1`):
 *   Repeats every `intervalMinutes` starting from `reminderTime` up to `reminderEndTime` (default "22:00").
 *   Returns `slotIndex` so each occurrence gets its own deduplication tag (`...-slot-<N>`).
 */
export function evaluateHabitReminder(params: {
  reminderTime?: string | null;
  reminderIntervalMinutes?: number | null;
  reminderEndTime?: string | null;
  currentTotalMinutes: number;
  onceWindowMinutes?: number;
}): ReminderDueResult {
  const {
    reminderTime,
    reminderIntervalMinutes,
    reminderEndTime,
    currentTotalMinutes,
    onceWindowMinutes = 60,
  } = params;

  const startMin = parseTimeToMinutes(reminderTime);
  if (startMin === null) return { due: false, slotIndex: null };

  const interval =
    typeof reminderIntervalMinutes === "number" && reminderIntervalMinutes > 0
      ? Math.floor(reminderIntervalMinutes)
      : 0;

  if (interval === 0) {
    const diff = currentTotalMinutes - startMin;
    return {
      due: diff >= 0 && diff < onceWindowMinutes,
      slotIndex: null,
    };
  }

  const endMin = parseTimeToMinutes(reminderEndTime || "22:00") ?? 22 * 60;
  if (currentTotalMinutes < startMin || currentTotalMinutes > endMin) {
    return { due: false, slotIndex: null };
  }

  const elapsed = currentTotalMinutes - startMin;
  const slotIndex = Math.floor(elapsed / interval);
  const slotStartMin = startMin + slotIndex * interval;
  const diffFromSlot = currentTotalMinutes - slotStartMin;
  const slotGrace = Math.min(interval, 15);

  return {
    due: diffFromSlot >= 0 && diffFromSlot < slotGrace,
    slotIndex,
  };
}
