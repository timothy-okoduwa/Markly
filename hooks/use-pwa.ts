// hooks/use-pwa.ts
"use client";

import { useState, useEffect, useCallback } from "react";
import { setDocument, deleteDocument, COLLECTIONS } from "@/lib/firebase/firestore";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function hashEndpoint(endpoint: string): string {
  let hash = 0;
  for (let i = 0; i < endpoint.length; i++) {
    const chr = endpoint.charCodeAt(i);
    hash = (hash << 5) - hash + chr;
    hash |= 0;
  }
  return `sub_${Math.abs(hash).toString(36)}`;
}

export function usePWA(userId?: string | null) {
  const [swRegistration, setSwRegistration] =
    useState<ServiceWorkerRegistration | null>(null);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermission>("default");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);

  const pushSupported =
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "Notification" in window;

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Detect standalone PWA mode
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsStandalone(standalone);

    // Detect iOS Safari
    const ua = window.navigator.userAgent;
    const ios =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setIsIOS(ios);

    // Online status
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Notification permission
    if ("Notification" in window) {
      setNotificationPermission(Notification.permission);
    }

    // Install prompt capture (Android / Desktop Chrome)
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    // Register Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then(async (reg) => {
          setSwRegistration(reg);
          if ("pushManager" in reg) {
            const existing = await reg.pushManager.getSubscription();
            setIsSubscribed(!!existing);
          }
        })
        .catch((err) => {
          console.error("Service Worker registration failed:", err);
        });
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const installApp = useCallback(async () => {
    if (!installPrompt) return false;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setInstallPrompt(null);
      setIsStandalone(true);
      return true;
    }
    return false;
  }, [installPrompt]);

  const subscribeToPush = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!pushSupported) {
      return {
        ok: false,
        message: "Push notifications are not supported in this browser.",
      };
    }
    if (isIOS && !isStandalone) {
      return {
        ok: false,
        message:
          "On iPhone/iPad, tap Share → Add to Home Screen first, then open Markly from your Home Screen to enable push notifications.",
      };
    }

    setPushLoading(true);
    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      if (permission !== "granted") {
        return {
          ok: false,
          message: "Notification permission was denied. Enable it in browser settings.",
        };
      }

      const reg =
        swRegistration || (await navigator.serviceWorker.ready);

      // Fetch VAPID_PUBLIC_KEY from server API (no NEXT_PUBLIC_ prefix needed)
      let vapidPublicKey = "";
      try {
        const keyRes = await fetch("/api/notifications/public-key");
        if (keyRes.ok) {
          const data = (await keyRes.json()) as { publicKey?: string };
          vapidPublicKey = data.publicKey || "";
        }
      } catch {
        // fall through to local SW notifications
      }

      if ("pushManager" in reg && vapidPublicKey) {
        let subscription = await reg.pushManager.getSubscription();
        if (!subscription) {
          subscription = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
          });
        }

        if (userId) {
          const subJson = subscription.toJSON();
          const docId = `${userId}_${hashEndpoint(subscription.endpoint)}`;
          await setDocument(COLLECTIONS.PUSH_SUBSCRIPTIONS, docId, {
            userId,
            subscription: subJson,
            timezone:
              Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
            userAgent: navigator.userAgent,
          });
        }

        setIsSubscribed(true);
        return { ok: true, message: "Push notifications enabled!" };
      }

      // Permission granted even without VAPID key (local SW notifications still work)
      setIsSubscribed(true);
      return {
        ok: true,
        message: "Notifications enabled on this device!",
      };
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not enable push notifications.";
      return { ok: false, message: msg };
    } finally {
      setPushLoading(false);
    }
  }, [pushSupported, isIOS, isStandalone, swRegistration, userId]);

  const unsubscribeFromPush = useCallback(async () => {
    setPushLoading(true);
    try {
      const reg =
        swRegistration ||
        ("serviceWorker" in navigator
          ? await navigator.serviceWorker.ready
          : null);
      if (reg && "pushManager" in reg) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          if (userId) {
            const docId = `${userId}_${hashEndpoint(sub.endpoint)}`;
            await deleteDocument(COLLECTIONS.PUSH_SUBSCRIPTIONS, docId).catch(
              () => {},
            );
          }
          await sub.unsubscribe();
        }
      }
      setIsSubscribed(false);
      return { ok: true, message: "Push notifications turned off." };
    } catch {
      return { ok: false, message: "Failed to turn off notifications." };
    } finally {
      setPushLoading(false);
    }
  }, [swRegistration, userId]);

  const sendTestNotification = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!pushSupported) {
      return { ok: false, message: "Notifications not supported here." };
    }
    try {
      const reg = swRegistration || (await navigator.serviceWorker.ready);
      const sub =
        "pushManager" in reg ? await reg.pushManager.getSubscription() : null;

      if (sub) {
        const res = await fetch("/api/notifications/test", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subscription: sub.toJSON(),
            title: "Markly Reminder ✨",
            message:
              "Push notifications are working! Your daily habit reminders will arrive right here.",
            url: "/dashboard",
          }),
        });
        if (res.ok) {
          return { ok: true, message: "Test push sent!" };
        }
      }

      // Fallback to local Service Worker notification
      if (Notification.permission === "granted" && reg.active) {
        reg.active.postMessage({
          type: "SHOW_NOTIFICATION",
          payload: {
            title: "Markly Reminder ✨",
            body: "Local notification test succeeded! Your device is ready.",
            url: "/dashboard",
          },
        });
        return { ok: true, message: "Test notification sent!" };
      }

      return {
        ok: false,
        message: "Enable notifications first to send a test.",
      };
    } catch {
      return { ok: false, message: "Could not send test notification." };
    }
  }, [pushSupported, swRegistration]);

  return {
    isStandalone,
    isIOS,
    isOnline,
    canInstall: !!installPrompt && !isStandalone,
    installApp,
    pushSupported,
    notificationPermission,
    isSubscribed,
    pushLoading,
    subscribeToPush,
    unsubscribeFromPush,
    sendTestNotification,
  };
}
