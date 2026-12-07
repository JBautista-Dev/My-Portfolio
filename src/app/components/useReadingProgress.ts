"use client";

import { useEffect, useState } from "react";

/** Header height plus a little room, used to decide which heading is "current". */
const READING_LINE = 120;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Reading position for the element with `articleId`:
 * - `progress`: 0–1 through the whole article.
 * - `activeIndex`: index of the last heading in `headingIds` scrolled past (-1 before the first).
 * - `sectionProgress`: activeIndex plus how far through that section you are
 *   (e.g. 2.5 = halfway through the third section), for drawing a track.
 */
export function useReadingProgress(articleId: string, headingIds: string[] = []) {
  const [state, setState] = useState({ progress: 0, activeIndex: -1, sectionProgress: -1 });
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
      const progress = total > 0 ? clamp((READING_LINE - rect.top) / total) : rect.top < READING_LINE ? 1 : 0;

      const tops = headings.map((heading) => heading.getBoundingClientRect().top);
      let activeIndex = -1;
      tops.forEach((top, i) => { if (top <= READING_LINE) activeIndex = i; });
      let sectionProgress = -1;
      if (activeIndex >= 0) {
        const start = tops[activeIndex];
        const isLast = activeIndex === tops.length - 1;
        // The last section ends when the whole article has been read.
        const fraction = isLast
          ? (progress >= 1 ? 1 : clamp((READING_LINE - start) / Math.max(1, rect.bottom - start - (window.innerHeight - READING_LINE))))
          : clamp((READING_LINE - start) / Math.max(1, tops[activeIndex + 1] - start));
        sectionProgress = activeIndex + fraction;
      }
      setState({ progress, activeIndex, sectionProgress });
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

  return state;
}
