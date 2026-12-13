// hooks/use-user-prefs.ts
"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "./use-auth";
import { getDocument, setDocument, COLLECTIONS } from "@/lib/firebase/firestore";

export type UserGender = "female" | "male" | "non-binary" | "prefer-not-to-say";
export type CompanionTone = "cheerleader" | "gentle" | "straight" | "mindful";

export interface UserPreferences {
  onboardingCompleted: boolean;
  preferredName: string;
  gender: UserGender;
  heightCm: number;
  weightKg: number;
  companionName: string;
  companionTone: CompanionTone;
  mainGoal: string;
  reminderSlot: "morning" | "afternoon" | "evening" | "none";
  cycleTrackingEnabled: boolean;
}

const DEFAULT_PREFS: UserPreferences = {
  onboardingCompleted: false,
  preferredName: "",
  gender: "prefer-not-to-say",
  heightCm: 168,
  weightKg: 65,
  companionName: "Momo",
  companionTone: "gentle",
  mainGoal: "Build daily consistency",
  reminderSlot: "morning",
  cycleTrackingEnabled: false,
};

const PREFS_EVENT = "markly-prefs-updated";

function storageKeyFor(uid: string) {
  return `markly-user-prefs-v2:${uid}`;
}

export function canShowCycleTracker(prefs: UserPreferences): boolean {
  if (prefs.gender === "male") return false;
  return Boolean(prefs.cycleTrackingEnabled);
}

export function useUserPrefs() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // Clean up legacy unscoped keys so accounts never bleed into each other
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem("markly-user-prefs-v1");
        window.localStorage.removeItem("markly-user-prefs-v2");
      } catch {
        // ignore
      }
    }

    if (!user) {
      setPrefs(DEFAULT_PREFS);
      setLoaded(false);
      return;
    }

    // Reset immediately for the new UID before loading
    setLoaded(false);
    const key = storageKeyFor(user.uid);
    let initial = DEFAULT_PREFS;

    if (typeof window !== "undefined") {
      try {
        const cached = window.localStorage.getItem(key);
        if (cached) {
          initial = { ...DEFAULT_PREFS, ...JSON.parse(cached) };
        }
      } catch {
        // ignore
      }
    }
    setPrefs(initial);

    let active = true;
    getDocument<Record<string, unknown>>(COLLECTIONS.USERS, user.uid)
      .then((doc) => {
        if (!active) return;
        if (doc && typeof doc.prefs === "object" && doc.prefs !== null) {
          const merged: UserPreferences = {
            ...DEFAULT_PREFS,
            ...(doc.prefs as Partial<UserPreferences>),
          };
          if (merged.gender === "male") {
            merged.cycleTrackingEnabled = false;
          }
          setPrefs(merged);
          if (typeof window !== "undefined") {
            window.localStorage.setItem(key, JSON.stringify(merged));
          }
        } else {
          // Brand-new account with no Firestore prefs yet — ensure clean defaults
          setPrefs(DEFAULT_PREFS);
          if (typeof window !== "undefined") {
            window.localStorage.removeItem(key);
          }
        }
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoaded(true);
      });

    const onPrefsUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ uid: string; prefs: UserPreferences }>)
        .detail;
      if (detail && detail.uid === user.uid) {
        setPrefs(detail.prefs);
        setLoaded(true);
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener(PREFS_EVENT, onPrefsUpdated);
    }

    return () => {
      active = false;
      if (typeof window !== "undefined") {
        window.removeEventListener(PREFS_EVENT, onPrefsUpdated);
      }
    };
  }, [user]);

  const updatePrefs = useCallback(
    async (partial: Partial<UserPreferences>) => {
      const next: UserPreferences = { ...prefs, ...partial };
      if (next.gender === "male") {
        next.cycleTrackingEnabled = false;
      }
      setPrefs(next);
      if (user && typeof window !== "undefined") {
        window.localStorage.setItem(
          storageKeyFor(user.uid),
          JSON.stringify(next),
        );
        window.dispatchEvent(
          new CustomEvent(PREFS_EVENT, {
            detail: { uid: user.uid, prefs: next },
          }),
        );
      }
      if (user) {
        try {
          await setDocument(COLLECTIONS.USERS, user.uid, {
            email: user.email || "",
            displayName: next.preferredName || user.displayName || "",
            prefs: next,
          });
        } catch (err) {
          console.error("Failed to sync user preferences:", err);
        }
      }
    },
    [prefs, user],
  );

  return {
    prefs,
    loaded,
    updatePrefs,
    showCycleTracker: canShowCycleTracker(prefs),
  };
}
