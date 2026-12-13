// app/(auth)/login/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { ChevronsRight, Sparkles } from "lucide-react";

const WAVE_BARS = [
  10, 12, 14, 16, 18, 22, 26, 30, 36, 44, 52, 62, 72, 82, 92, 78, 66, 56, 48,
  40, 34, 28, 24, 20, 16, 14, 12, 10,
];

export default function LoginPage() {
  const { isAuthenticated, loading, login, error } = useAuth();
  const router = useRouter();
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (isAuthenticated && !loading) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, loading, router]);

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await login();
    } catch {
      // error is displayed via useAuth().error
    } finally {
      setSigningIn(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-gradient-to-b from-[#D2B9FA] via-[#C6A7F7] to-[#B794F4]">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-white border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-[#EFEAF9] dark:bg-[#13121A] sm:p-6">
      <div className="relative w-full max-w-[440px] min-h-[100dvh] sm:min-h-[780px] sm:rounded-[40px] overflow-hidden bg-gradient-to-b from-[#D4BCFA] via-[#C7A8F8] to-[#B995F5] text-white shadow-2xl flex flex-col justify-between px-7 pt-safe pb-10">
        {/* Decorative orbital rings SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 520"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
          fill="none"
        >
          <ellipse
            cx="235"
            cy="240"
            rx="115"
            ry="175"
            stroke="white"
            strokeWidth="1"
          />
          <ellipse
            cx="155"
            cy="275"
            rx="165"
            ry="110"
            stroke="white"
            strokeWidth="1"
          />
          <circle cx="205" cy="195" r="85" stroke="white" strokeWidth="0.9" />
        </svg>

        {/* Top brand mark */}
        <div className="relative z-10 flex items-center justify-between pt-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold tracking-wide">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Markly</span>
          </div>
          <span className="text-xs font-medium text-white/80">
            Daily Habit PWA
          </span>
        </div>

        {/* Center floating pastel bubbles + wave */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center my-6">
          <div className="relative w-full max-w-[320px] h-[290px]">
            {/* 45% Warm Yellow Bubble */}
            <div className="animate-float-slow absolute left-5 top-2 flex h-[78px] w-[78px] items-center justify-center rounded-full bg-[#FBE79C] text-[#111518] shadow-lg">
              <span className="text-lg font-semibold tracking-tight">45%</span>
            </div>

            {/* 30% Soft Peach Bubble */}
            <div
              className="animate-float-slow absolute right-2 top-[92px] flex h-[76px] w-[76px] items-center justify-center rounded-full bg-[#FAD9C4] text-[#111518] shadow-lg"
              style={{ animationDelay: "1.2s" }}
            >
              <span className="text-lg font-semibold tracking-tight">30%</span>
            </div>

            {/* Lotus / Botanical Emblem */}
            <div className="absolute left-10 top-[140px] opacity-85">
              <svg
                aria-hidden="true"
                width="48"
                height="48"
                viewBox="0 0 48 48"
                fill="none"
              >
                <path
                  d="M24 6C26.5 14 26.5 20 24 24C21.5 20 21.5 14 24 6Z"
                  fill="white"
                  fillOpacity="0.9"
                />
                <path
                  d="M11 16C18 18 22 21 24 25C19 25 14 22 11 16Z"
                  fill="white"
                  fillOpacity="0.75"
                />
                <path
                  d="M37 16C30 18 26 21 24 25C29 25 34 22 37 16Z"
                  fill="white"
                  fillOpacity="0.75"
                />
                <path
                  d="M14 31C19 28 22 27 24 25C22 30 19 33 14 31Z"
                  fill="white"
                  fillOpacity="0.6"
                />
                <path
                  d="M34 31C29 28 26 27 24 25C26 30 29 33 34 31Z"
                  fill="white"
                  fillOpacity="0.6"
                />
              </svg>
            </div>

            {/* 15% Soft Mint Bubble */}
            <div
              className="animate-float-slow absolute left-1/2 -translate-x-1/2 bottom-10 flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#C6ECE2] text-[#111518] shadow-lg"
              style={{ animationDelay: "2.1s" }}
            >
              <span className="text-base font-semibold tracking-tight">15%</span>
            </div>
          </div>

          {/* Rhythmic vertical wave bars */}
          <div
            aria-hidden="true"
            className="w-full flex items-end justify-between gap-1 h-16 px-1 opacity-75"
          >
            {WAVE_BARS.map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-full bg-white/80"
                style={{ height: `${Math.max(8, Math.round(h * 0.65))}%` }}
              />
            ))}
          </div>
        </div>

        {/* Bottom Editorial CTA */}
        <div className="relative z-10 space-y-5">
          {error && (
            <div className="rounded-2xl bg-red-500/20 border border-white/25 px-4 py-2.5 text-xs text-white backdrop-blur-sm">
              {error}
            </div>
          )}

          <div className="flex items-end justify-between gap-4">
            <h1 className="text-[32px] leading-[1.12] font-medium tracking-tight text-white">
              Start your
              <br />
              journey with
              <br />
              intention.
            </h1>

            <button
              type="button"
              onClick={handleLogin}
              disabled={signingIn}
              aria-label="Continue with Google"
              className="group flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full bg-[#111518] text-white shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-60"
            >
              {signingIn ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <ChevronsRight className="h-7 w-7 transition-transform group-hover:translate-x-0.5" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={handleLogin}
            disabled={signingIn}
            className="w-full flex items-center justify-center gap-2.5 rounded-full bg-white/95 hover:bg-white text-[#111518] py-3.5 px-5 text-sm font-semibold shadow-md active:scale-[0.98] transition disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>{signingIn ? "Connecting…" : "Continue with Google"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
