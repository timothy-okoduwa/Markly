// app/api/notifications/cron/route.ts
import { NextResponse } from "next/server";
import { getWebPush } from "@/lib/push-server";
import { evaluateHabitReminder } from "@/lib/reminder-utils";
import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  collection,
  getDocs,
  deleteDoc,
  setDoc,
  doc,
} from "firebase/firestore";

function getServerFirestore() {
  const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  const app =
    getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  return getFirestore(app);
}

function getLocalDateAndMinutes(timezone: string): {
  dateStr: string;
  totalMinutes: number;
} {
  const now = new Date();
  const tz = timezone || "UTC";
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const y = parts.find((p) => p.type === "year")?.value ?? "2026";
    const m = parts.find((p) => p.type === "month")?.value ?? "01";
    const d = parts.find((p) => p.type === "day")?.value ?? "01";
    let h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
    if (h === 24) h = 0;
    const min = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    return { dateStr: `${y}-${m}-${d}`, totalMinutes: h * 60 + min };
  } catch {
    return {
      dateStr: now.toISOString().slice(0, 10),
      totalMinutes: now.getUTCHours() * 60 + now.getUTCMinutes(),
    };
  }
}

function isDueInWindow(reminderTime: string, currentTotal: number): boolean {
  const [remHour, remMin] = reminderTime.split(":").map(Number);
  if (Number.isNaN(remHour) || Number.isNaN(remMin)) return false;
  const diff = currentTotal - (remHour * 60 + remMin);
  return diff >= 0 && diff < 60;
}

const SLOT_TIMES: Record<string, string> = {
  morning: "08:00",
  afternoon: "13:00",
  evening: "19:30",
};

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (
    process.env.CRON_SECRET &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const wp = getWebPush();
  if (!wp) {
    return NextResponse.json(
      { ok: false, skipped: "VAPID keys not configured" },
      { status: 200 },
    );
  }

  try {
    const db = getServerFirestore();
    const [subsSnap, trackersSnap, entriesSnap, usersSnap] = await Promise.all([
      getDocs(collection(db, "pushSubscriptions")),
      getDocs(collection(db, "trackers")),
      getDocs(collection(db, "entries")),
      getDocs(collection(db, "users")),
    ]);

    if (subsSnap.empty) {
      return NextResponse.json({ ok: true, sent: 0, checked: 0 });
    }

    // Build entry counts per (trackerId, date)
    const entryCounts = new Map<string, number>();
    entriesSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (!data.trackerId || !data.date) return;
      const key = `${data.trackerId}_${data.date}`;
      entryCounts.set(key, (entryCounts.get(key) || 0) + 1);
    });

    // Build user reminder slots
    const userPrefsMap = new Map<
      string,
      { reminderSlot?: string; companionName?: string }
    >();
    usersSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.prefs) {
        userPrefsMap.set(docSnap.id, data.prefs);
      }
    });

    const trackersByUser = new Map<
      string,
      Array<{
        id: string;
        title: string;
        icon?: string;
        goalCount?: number;
        reminderTime?: string;
        reminderEnabled?: boolean;
        reminderIntervalMinutes?: number | null;
        reminderEndTime?: string | null;
      }>
    >();

    trackersSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (!data.userId) return;
      const list = trackersByUser.get(data.userId) || [];
      list.push({
        id: docSnap.id,
        title: data.title,
        icon: data.icon,
        goalCount: data.goalCount ?? 1,
        reminderTime: data.reminderTime,
        reminderEnabled: data.reminderEnabled,
        reminderIntervalMinutes: data.reminderIntervalMinutes ?? null,
        reminderEndTime: data.reminderEndTime ?? null,
      });
      trackersByUser.set(data.userId, list);
    });

    let sent = 0;
    let checked = 0;
    const errors: string[] = [];
    const details: Array<{
      tz: string;
      localMin: number;
      unscored: number;
      dueReminders: string[];
    }> = [];

    for (const subDoc of subsSnap.docs) {
      checked++;
      const subData = subDoc.data();
      const userId = subData.userId as string | undefined;
      const timezone = (subData.timezone as string) || "UTC";
      const subscription = subData.subscription;
      if (!userId || !subscription?.endpoint) continue;

      const { dateStr, totalMinutes } = getLocalDateAndMinutes(timezone);
      const userTrackers = trackersByUser.get(userId) || [];

      const sentTagsForToday: string[] =
        subData.sentTodayDate === dateStr && Array.isArray(subData.sentTags)
          ? [...(subData.sentTags as string[])]
          : [];
      let tagsChanged = false;

      const unscored = userTrackers.filter((t) => {
        const count = entryCounts.get(`${t.id}_${dateStr}`) || 0;
        return count < Math.max(1, t.goalCount ?? 1);
      });

      const sendPush = async (payload: Record<string, string>) => {
        const tag = payload.tag;
        if (tag && sentTagsForToday.includes(tag)) return;
        try {
          await wp.sendNotification(subscription, JSON.stringify(payload));
          sent++;
          if (tag) {
            sentTagsForToday.push(tag);
            tagsChanged = true;
          }
        } catch (err: unknown) {
          const statusCode =
            typeof err === "object" && err !== null && "statusCode" in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          const msg = err instanceof Error ? err.message : String(err);
          errors.push(`status=${statusCode}:${msg.slice(0, 80)}`);
          if (statusCode === 410 || statusCode === 404) {
            await deleteDoc(doc(db, "pushSubscriptions", subDoc.id)).catch(
              () => {},
            );
          }
        }
      };

      // 1. Per-habit reminders (only if not yet scored today / goal not met)
      for (const habit of unscored) {
        if (!habit.reminderEnabled || !habit.reminderTime) continue;
        const { due, slotIndex } = evaluateHabitReminder({
          reminderTime: habit.reminderTime,
          reminderIntervalMinutes: habit.reminderIntervalMinutes,
          reminderEndTime: habit.reminderEndTime,
          currentTotalMinutes: totalMinutes,
          onceWindowMinutes: 60,
        });
        if (!due) continue;

        const tag =
          slotIndex !== null
            ? `habit-${habit.id}-${dateStr}-slot-${slotIndex}`
            : `habit-${habit.id}-${dateStr}`;
        const body =
          slotIndex !== null
            ? `Recurring check-in (every ${habit.reminderIntervalMinutes}m) — tap to log!`
            : "Time to score today's habit in Markly — tap to check in!";

        await sendPush({
          title: `${habit.icon ? `${habit.icon} ` : ""}${habit.title}`,
          body,
          icon: "/android-chrome-192x192.png",
          badge: "/android-chrome-192x192.png",
          url: `/trackers/${habit.id}`,
          tag,
        });
      }

      // 2. Daily digest reminder slot if unscored habits remain
      const uPrefs = userPrefsMap.get(userId);
      const slotTime = uPrefs?.reminderSlot
        ? SLOT_TIMES[uPrefs.reminderSlot]
        : undefined;
      if (
        slotTime &&
        unscored.length > 0 &&
        isDueInWindow(slotTime, totalMinutes)
      ) {
        await sendPush({
          title: `${uPrefs?.companionName || "Momo"}: ${unscored.length} habit${unscored.length === 1 ? "" : "s"} left today`,
          body: "Tap to score and update your daily habits in Markly.",
          icon: "/android-chrome-192x192.png",
          badge: "/android-chrome-192x192.png",
          url: "/dashboard",
          tag: `digest-${dateStr}`,
        });
      }

      if (tagsChanged) {
        await setDoc(
          doc(db, "pushSubscriptions", subDoc.id),
          { sentTodayDate: dateStr, sentTags: sentTagsForToday },
          { merge: true },
        ).catch(() => {});
      }

      details.push({
        tz: timezone,
        localMin: totalMinutes,
        unscored: unscored.length,
        dueReminders: unscored
          .filter((h) => h.reminderEnabled && h.reminderTime)
          .map((h) =>
            h.reminderIntervalMinutes
              ? `${h.title}@${h.reminderTime}-${h.reminderEndTime || "22:00"}/every-${h.reminderIntervalMinutes}m`
              : `${h.title}@${h.reminderTime}`,
          ),
      });
    }

    return NextResponse.json({
      ok: true,
      sent,
      checked,
      errors,
      details,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Cron execution error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
