// app/(protected)/settings/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useAuth } from "@/hooks/use-auth";
import { usePWA } from "@/hooks/use-pwa";
import { useTrackers } from "@/hooks/use-trackers";
import { useAllEntries } from "@/hooks/use-all-entries";
import { useUserPrefs } from "@/hooks/use-user-prefs";
import { deleteUserAccountAndData } from "@/lib/firebase/account";
import { MotionPage } from "@/components/motion/primitives";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ArrowLeft,
  Bell,
  BellRing,
  Download,
  FileJson,
  FileSpreadsheet,
  LogOut,
  Monitor,
  Moon,
  Share,
  Smartphone,
  Sun,
  CheckCircle2,
  Droplets,
  Sparkles,
  ChevronRight,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function SettingsPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const { theme, setTheme } = useTheme();
  const { trackers } = useTrackers();
  const { allEntries } = useAllEntries(trackers);
  const { prefs, updatePrefs } = useUserPrefs();
  const {
    isStandalone,
    isIOS,
    canInstall,
    installApp,
    pushSupported,
    notificationPermission,
    isSubscribed,
    pushLoading,
    subscribeToPush,
    unsubscribeFromPush,
    sendTestNotification,
  } = usePWA(user?.uid);

  const initials =
    user?.displayName
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "MK";

  const handleTogglePush = async (enabled: boolean) => {
    const res = enabled
      ? await subscribeToPush()
      : await unsubscribeFromPush();
    if (res.ok) {
      toast.success(res.message);
    } else {
      toast.info(res.message);
    }
  };

  const handleTestPush = async () => {
    const res = await sendTestNotification();
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  };

  const handleExportJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "Markly",
      habits: trackers,
      entries: allEntries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `markly-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported habits backup as JSON");
  };

  const handleExportCSV = () => {
    const trackerNames = new Map(trackers.map((t) => [t.id, t.title]));
    const rows = [
      ["Date", "Habit", "Tracker ID"],
      ...allEntries.map((e) => [
        e.date,
        `"${(trackerNames.get(e.trackerId) || "Unknown").replace(/"/g, '""')}"`,
        e.trackerId,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `markly-entries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported check-ins as CSV");
  };

  return (
    <MotionPage className="space-y-5 pb-6">
      {/* Top Bar */}
      <header className="flex items-center justify-between pt-1">
        <Link
          href="/dashboard"
          aria-label="Back to Home"
          className="liquid-glass-button flex h-10 w-10 items-center justify-center rounded-full text-foreground"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
        </Link>
        <h1 className="text-[17px] font-bold tracking-tight text-foreground">
          Settings
        </h1>
        <div className="w-10" />
      </header>

      {/* Profile Pastel Card */}
      <section className="rounded-[28px] bg-[#E2D6FA] dark:bg-[#2A223D] p-5 flex items-center gap-4">
        <Avatar className="h-14 w-14 ring-2 ring-white/80 dark:ring-white/20 shadow-sm">
          <AvatarImage
            src={user?.photoURL || undefined}
            alt={user?.displayName || "Profile"}
          />
          <AvatarFallback className="bg-[#FBE79C] text-[#111518] font-bold">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[#111518] dark:text-white truncate">
            {user?.displayName || "Markly User"}
          </h2>
          <p className="text-xs text-zinc-700 dark:text-zinc-300 truncate">
            {user?.email}
          </p>
          <p className="text-[11px] font-semibold text-zinc-700/80 dark:text-zinc-300 mt-1">
            {trackers.length} active habit{trackers.length === 1 ? "" : "s"} ·{" "}
            {allEntries.length} total check-ins
          </p>
        </div>
      </section>

      {/* Companion Mascot Card (Onboarding link only shown if user hasn't completed it yet) */}
      <section className="rounded-[26px] bg-white dark:bg-[#1C1B26] p-4 border border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/mascot.png"
            alt={prefs.companionName}
            className="h-12 w-12 object-contain shrink-0 drop-shadow-xs"
          />
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-foreground truncate">
              Companion: {prefs.companionName}
            </h3>
            <p className="text-xs text-muted-foreground truncate">
              {prefs.mainGoal}
            </p>
          </div>
        </div>

        {!prefs.onboardingCompleted && (
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-1 rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] px-3.5 py-2 text-xs font-bold shrink-0 active:scale-95 transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Complete Setup
          </Link>
        )}
      </section>

      {/* Cycle & Period Tracker Toggle (Hidden for Male users) */}
      {prefs.gender !== "male" && (
        <section className="rounded-[26px] bg-white dark:bg-[#1C1B26] p-5 border border-black/[0.04] dark:border-white/[0.06] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EDE0E8] dark:bg-[#32222E] text-rose-500">
                <Droplets className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  Cycle &amp; Period Tracker
                </h3>
                <p className="text-xs text-muted-foreground">
                  Medically grounded phase &amp; fertility predictions
                </p>
              </div>
            </div>

            <Switch
              checked={prefs.cycleTrackingEnabled}
              onCheckedChange={(checked) =>
                updatePrefs({ cycleTrackingEnabled: checked })
              }
              aria-label="Toggle cycle tracker"
            />
          </div>

          {prefs.cycleTrackingEnabled && (
            <Link
              href="/cycle"
              className="flex items-center justify-between rounded-2xl bg-[#EDE0E8]/60 dark:bg-[#32222E] px-3.5 py-2.5 text-xs font-bold text-[#111518] dark:text-white"
            >
              <span>Open Cycle &amp; Period Tracker</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          )}
        </section>
      )}

      {/* Push Notifications Card */}
      <section className="rounded-[26px] bg-white dark:bg-[#1C1B26] p-5 border border-black/[0.04] dark:border-white/[0.06] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#DCEBF8] dark:bg-[#1E2B3A] text-[#111518] dark:text-white">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Push Notifications
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Receive habit reminders even when Markly is closed.
              </p>
            </div>
          </div>

          <Switch
            checked={isSubscribed && notificationPermission === "granted"}
            disabled={!pushSupported || pushLoading}
            onCheckedChange={handleTogglePush}
            aria-label="Toggle push notifications"
          />
        </div>

        {isIOS && !isStandalone && (
          <div className="rounded-2xl bg-[#EFE9DB] dark:bg-[#2E2A20] p-3 text-xs text-[#111518] dark:text-zinc-200 flex items-start gap-2.5">
            <Share className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              On iPhone/iPad, tap <strong>Share → Add to Home Screen</strong>{" "}
              first, then open Markly from your Home Screen to enable push
              notifications.
            </span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-border/60">
          <span className="text-xs text-muted-foreground">
            Status:{" "}
            <strong className="text-foreground capitalize">
              {isSubscribed && notificationPermission === "granted"
                ? "Active"
                : notificationPermission}
            </strong>
          </span>

          <button
            type="button"
            disabled={!isSubscribed || notificationPermission !== "granted"}
            onClick={handleTestPush}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] px-3.5 py-1.5 text-xs font-bold disabled:opacity-40 active:scale-95 transition"
          >
            <BellRing className="h-3.5 w-3.5" />
            Send Test Push
          </button>
        </div>
      </section>

      {/* Install PWA Card */}
      <section className="rounded-[26px] bg-white dark:bg-[#1C1B26] p-5 border border-black/[0.04] dark:border-white/[0.06] space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#D8EAE8] dark:bg-[#1C2F2E] text-[#111518] dark:text-white">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Mobile App (PWA)
              </h3>
              <p className="text-xs text-muted-foreground">
                {isStandalone
                  ? "Installed & running as a standalone app"
                  : "Save Markly to your phone home screen"}
              </p>
            </div>
          </div>

          {isStandalone ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#D8EAE8] dark:bg-[#1C2F2E] px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Installed
            </span>
          ) : canInstall ? (
            <button
              type="button"
              onClick={installApp}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] px-3.5 py-2 text-xs font-bold active:scale-95 transition"
            >
              <Download className="h-3.5 w-3.5" />
              Install
            </button>
          ) : null}
        </div>
      </section>

      {/* Appearance Card */}
      <section className="rounded-[26px] bg-white dark:bg-[#1C1B26] p-5 border border-black/[0.04] dark:border-white/[0.06] space-y-3.5">
        <h3 className="text-sm font-bold text-foreground">Appearance</h3>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: "light", label: "Light Pastel", icon: Sun },
            { id: "dark", label: "Soft Dark", icon: Moon },
            { id: "system", label: "System", icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-2xl py-3 px-2 text-xs font-bold transition active:scale-95",
                  active
                    ? "bg-[#111518] text-white dark:bg-[#E2D6FA] dark:text-[#111518] shadow-xs"
                    : "bg-muted/60 text-foreground hover:bg-muted",
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Export Data Card */}
      <section className="rounded-[26px] bg-white dark:bg-[#1C1B26] p-5 border border-black/[0.04] dark:border-white/[0.06] space-y-3">
        <div>
          <h3 className="text-sm font-bold text-foreground">Export Your Data</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Download your habits and complete check-in history anytime.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportJSON}
            className="flex items-center justify-center gap-2 rounded-2xl bg-muted/60 hover:bg-muted py-2.5 text-xs font-bold text-foreground transition active:scale-95"
          >
            <FileJson className="h-4 w-4" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center justify-center gap-2 rounded-2xl bg-muted/60 hover:bg-muted py-2.5 text-xs font-bold text-foreground transition active:scale-95"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </section>

      {/* Sign Out & Delete Account */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 rounded-[22px] bg-[#EDE0E8] dark:bg-[#32222E] py-3.5 text-sm font-bold text-rose-700 dark:text-rose-300 active:scale-[0.98] transition"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>

        <button
          type="button"
          onClick={() => setDeleteDialogOpen(true)}
          className="w-full flex items-center justify-center gap-2 rounded-[22px] bg-transparent border border-destructive/30 py-3 text-xs font-bold text-destructive hover:bg-destructive/5 active:scale-[0.98] transition"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete Account &amp; All Data
        </button>
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-[28px]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your Markly account?</AlertDialogTitle>
            <AlertDialogDescription>
              This action is permanent and cannot be undone. All of your habits,
              check-in history, streaks, cycle logs, and reminder settings will
              be permanently erased.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={deletingAccount}
              className="rounded-full"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingAccount}
              className="rounded-full bg-destructive text-white hover:bg-destructive/90"
              onClick={async (e) => {
                e.preventDefault();
                if (!user) return;
                setDeletingAccount(true);
                try {
                  await deleteUserAccountAndData(user);
                  toast.success("Your account and all data have been deleted.");
                  setDeleteDialogOpen(false);
                  router.replace("/login");
                } catch (err) {
                  toast.error(
                    err instanceof Error
                      ? err.message
                      : "Could not delete account. Please sign in again and retry.",
                  );
                } finally {
                  setDeletingAccount(false);
                }
              }}
            >
              {deletingAccount ? "Deleting…" : "Yes, Delete Everything"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <p className="text-center text-[11px] text-muted-foreground pt-1">
        Markly v2.1 · Pure PWA · Open Runde
      </p>
    </MotionPage>
  );
}
