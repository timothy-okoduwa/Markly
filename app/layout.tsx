// app/layout.tsx

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Toaster } from "sonner";

const openRunde = localFont({
  src: [
    {
      path: "./fonts/open-runde/open-runde-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/open-runde/open-runde-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/open-runde/open-runde-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/open-runde/open-runde-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-open-runde",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F5FA" },
    { media: "(prefers-color-scheme: dark)", color: "#13121A" },
  ],
};

export const metadata: Metadata = {
  title: "Markly — Track Your Habits With Intention",
  description:
    "A calm, mobile-first habit & cycle tracker PWA with weekly insights, streaks, and gentle reminders.",
  applicationName: "Markly",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Markly",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icon.svg?v=4", type: "image/svg+xml" },
      { url: "/favicon-32x32.png?v=4", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png?v=4", sizes: "16x16", type: "image/png" },
      { url: "/android-chrome-192x192.png?v=4", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png?v=4", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${openRunde.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased selection:bg-violet-200 selection:text-zinc-900">
        <Providers>
          {children}
          <Toaster
            position="top-center"
            richColors
            toastOptions={{
              className:
                "!rounded-2xl !shadow-lg !border !border-black/5 dark:!border-white/10 !font-sans",
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
