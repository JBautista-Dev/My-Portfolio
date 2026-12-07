"use client";

import { useEffect, useState } from "react";

/** Header height plus a little room, used to decide which heading is "current". */
const READING_LINE = 120;

/**
 * How far the reader is through the element with `articleId` (0–1), and
 * which of `headingIds` was most recently scrolled past.
 */
export function useReadingProgress(articleId: string, headingIds: string[] = []) {
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const ids = headingIds.join("|");

  useEffect(() => {
    const article = document.getElementById(articleId);
    if (!article) return;
    const headings = ids ? ids.split("|").map((id) => document.getElementById(id)).filter((el) => el !== null) : [];
    let frame = 0;

    function measure() {
      frame = 0;
      const rect = article!.getBoundingClientRect();
      // 0 when the article top reaches the reading line, 1 when its end
      // reaches the bottom of the viewport.
      const total = rect.height - (window.innerHeight - READING_LINE);
      const read = READING_LINE - rect.top;
      setProgress(total > 0 ? Math.min(1, Math.max(0, read / total)) : rect.top < READING_LINE ? 1 : 0);

      let current: string | null = null;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= READING_LINE) current = heading.id;
        else break;
      }
      setActiveId(current);
    }

    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [articleId, ids]);

  return { progress, activeId };
}
