"use client";

import { useEffect, useState } from "react";
import { adminExpiredLogin } from "@/lib/admin-idle";

const renewalInterval = 30_000;
const activityEvents = ["pointerdown", "keydown", "input", "wheel"] as const;

function toSeconds(milliseconds: number) {
  return Math.max(0, Math.ceil(milliseconds / 1000));
}

export default function AdminSessionTimer({ initialRemainingMs }: { initialRemainingMs: number }) {
  const [seconds, setSeconds] = useState(() => toSeconds(initialRemainingMs));

  useEffect(() => {
    let deadline = Date.now() + initialRemainingMs;
    let nextRenewal = 0;
    let hadActivity = false;
    let pending = false;
    let stopped = false;

    async function sync(intent: "activity" | "check") {
      if (pending || stopped) return;
      pending = true;
      if (intent === "activity") {
        hadActivity = false;
        nextRenewal = Date.now() + renewalInterval;
      }

      try {
        const response = await fetch("/admin/session", { method: "POST", body: intent });
        if (response.status === 401) {
          if (!stopped) window.location.replace(adminExpiredLogin);
          return;
        }
        if (!response.ok) throw new Error("Could not check admin session");

        const { remainingMs } = await response.json() as { remainingMs: number };
        deadline = Date.now() + remainingMs;
        if (!stopped) setSeconds(toSeconds(remainingMs));
      } catch {
        if (!stopped && deadline <= Date.now()) window.location.replace(adminExpiredLogin);
      } finally {
        pending = false;
      }
    }

    function tick() {
      const now = Date.now();
      setSeconds(toSeconds(deadline - now));
      if (deadline <= now) void sync("check");
      else if (hadActivity && now >= nextRenewal) void sync("activity");
    }

    function recordActivity() {
      hadActivity = true;
      tick();
    }

    const timer = window.setInterval(tick, 1000);
    for (const event of activityEvents) window.addEventListener(event, recordActivity, { passive: true });
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pageshow", tick);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      for (const event of activityEvents) window.removeEventListener(event, recordActivity);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pageshow", tick);
    };
  }, [initialRemainingMs]);

  const countdown = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="text-xs tabular-nums text-dim">
      <span role="timer" aria-label={`Idle sign-out in ${countdown}`} className={seconds <= 60 ? "font-medium text-warning" : undefined}>session {countdown}</span>
      <span role="status" className="sr-only">{seconds > 0 && seconds <= 60 ? "You’ll be signed out soon. Keep working to stay signed in." : ""}</span>
    </div>
  );
}
