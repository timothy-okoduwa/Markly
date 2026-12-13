// app/api/notifications/test/route.ts
import { NextResponse } from "next/server";
import { getWebPush } from "@/lib/push-server";

export async function POST(request: Request) {
  try {
    const wp = getWebPush();
    if (!wp) {
      return NextResponse.json(
        {
          error:
            "VAPID keys are not configured on the server yet. Add NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY to your environment.",
        },
        { status: 503 },
      );
    }

    const body = await request.json();
    const { subscription, title, message, url } = body || {};

    if (!subscription || !subscription.endpoint) {
      return NextResponse.json(
        { error: "Missing push subscription" },
        { status: 400 },
      );
    }

    const payload = JSON.stringify({
      title: title || "Markly Habit Reminder",
      body:
        message ||
        "Push notifications are live! You're all set to stay consistent.",
      icon: "/android-chrome-192x192.png",
      badge: "/android-chrome-192x192.png",
      url: url || "/dashboard",
      tag: "markly-test",
    });

    await wp.sendNotification(subscription, payload);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode?: number }).statusCode)
        : 500;
    const message =
      err instanceof Error ? err.message : "Failed to send push notification";
    return NextResponse.json({ error: message }, { status: statusCode || 500 });
  }
}
