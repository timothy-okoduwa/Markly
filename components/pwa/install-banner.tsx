// components/pwa/install-banner.tsx
"use client";

import { useState, useEffect } from "react";
import { Download, Share, X, WifiOff, Smartphone } from "lucide-react";
import { usePWA } from "@/hooks/use-pwa";
import { useAuth } from "@/hooks/use-auth";

export function InstallBanner() {
  const { user } = useAuth();
  const { isStandalone, isIOS, isOnline, canInstall, installApp } = usePWA(
    user?.uid,
  );
  const [dismissed, setDismissed] = useState(true);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem("markly-install-dismissed");
    setDismissed(saved === "true");
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("markly-install-dismissed", "true");
    }
  };

  return (
    <>
      {!isOnline && (
        <div className="mb-3 flex items-center justify-center gap-2 rounded-2xl bg-[#EFE9DB] dark:bg-[#2E2A20] px-3.5 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-200">
          <WifiOff className="h-3.5 w-3.5" />
          <span>You&apos;re offline — check-ins will sync automatically</span>
        </div>
      )}

      {!isStandalone && !dismissed && (canInstall || isIOS) && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-[22px] bg-[#E2D6FA]/75 dark:bg-[#2A223D] px-4 py-3 border border-black/[0.04] dark:border-white/[0.06]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/80 dark:bg-white/10 text-[#111518] dark:text-white">
              <Smartphone className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#111518] dark:text-white truncate">
                Install Markly App
              </p>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 truncate">
                Add to home screen for push reminders
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canInstall ? (
              <button
                type="button"
                onClick={installApp}
                className="inline-flex items-center gap-1 rounded-full bg-[#111518] dark:bg-[#E2D6FA] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#111518] active:scale-95 transition"
              >
                <Download className="h-3 w-3" />
                Install
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="inline-flex items-center gap-1 rounded-full bg-[#111518] dark:bg-[#E2D6FA] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#111518] active:scale-95 transition"
              >
                <Share className="h-3 w-3" />
                How to
              </button>
            )}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install banner"
              className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-500 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install Markly on iPhone"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-[28px] bg-white dark:bg-[#1C1B26] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#111518] dark:text-white">
                Add Markly to Home Screen
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close guide"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 dark:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
              <li className="flex items-start gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E2D6FA] text-xs font-bold text-[#111518]">
                  1
                </span>
                <span>
                  Tap the <strong>Share</strong> icon in Safari&apos;s bottom
                  toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D8EAE8] text-xs font-bold text-[#111518]">
                  2
                </span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFE9DB] text-xs font-bold text-[#111518]">
                  3
                </span>
                <span>
                  Open Markly from your Home Screen and turn on{" "}
                  <strong>Push Reminders</strong> in Settings.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full rounded-full bg-[#111518] dark:bg-[#E2D6FA] py-3 text-sm font-semibold text-white dark:text-[#111518]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
