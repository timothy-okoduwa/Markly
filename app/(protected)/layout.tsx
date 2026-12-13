// app/(protected)/layout.tsx

"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useUserPrefs } from "@/hooks/use-user-prefs";
import { BottomNav } from "@/components/layout/bottom-nav";
import { InstallBanner } from "@/components/pwa/install-banner";
import { useDailyReminders } from "@/hooks/use-daily-reminders";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAuthenticated, loading } = useAuth();
  const { prefs, loaded: prefsLoaded } = useUserPrefs();
  const router = useRouter();
  const pathname = usePathname();
  useDailyReminders();

  useEffect(() => {
    if (!isAuthenticated && !loading) {
      router.push("/login");
    }
  }, [isAuthenticated, loading, router]);

  // Guide any user who hasn't completed onboarding yet (including v1 users!) to /onboarding
  // Skipping only defers onboarding for the current session; after logout & login, they are routed back to /onboarding.
  useEffect(() => {
    if (!isAuthenticated || loading || !prefsLoaded || !user) return;

    const skippedThisSession =
      typeof window !== "undefined" &&
      window.sessionStorage.getItem(`markly-onboarding-skipped:${user.uid}`) ===
        "1";

    if (
      !prefs.onboardingCompleted &&
      !skippedThisSession &&
      pathname !== "/onboarding"
    ) {
      router.replace("/onboarding");
    } else if (prefs.onboardingCompleted && pathname === "/onboarding") {
      router.replace("/dashboard");
    }
  }, [
    user,
    isAuthenticated,
    loading,
    prefsLoaded,
    prefs.onboardingCompleted,
    pathname,
    router,
  ]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-3 bg-background">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#111518] dark:border-[#E2D6FA] border-t-transparent" />
        <p className="text-xs font-medium text-muted-foreground">
          Loading Markly…
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <main className="mx-auto w-full max-w-[500px] px-4 pt-safe pb-28">
        {pathname !== "/onboarding" && <InstallBanner />}
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
