"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { analyticsPath } from "@/lib/portfolio-analytics";

export default function PortfolioPageView() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    const path = pathname && analyticsPath(pathname);
    if (!path) {
      lastPath.current = null;
      return;
    }

    function record() {
      if (!path || document.visibilityState !== "visible" || navigator.doNotTrack === "1" || lastPath.current === path) return;
      lastPath.current = path;
      void fetch(`/api/analytics?path=${encodeURIComponent(path)}`, {
        method: "POST", credentials: "omit", keepalive: true,
      }).catch(() => {});
    }

    function recordRestoredPage(event: PageTransitionEvent) {
      if (!event.persisted) return;
      lastPath.current = null;
      record();
    }

    record();
    document.addEventListener("visibilitychange", record);
    window.addEventListener("pageshow", recordRestoredPage);
    return () => {
      document.removeEventListener("visibilitychange", record);
      window.removeEventListener("pageshow", recordRestoredPage);
    };
  }, [pathname]);

  return null;
}
