"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { TocEntry } from "@/lib/blog-headings";
import { useReadingProgress } from "./useReadingProgress";

export const ARTICLE_BODY_ID = "article-body";

// Dot centre: item top padding (4px) + half the first line (~9px).
const DOT_OFFSET = 13;

/** Thin bar pinned under the sticky header (68px) that fills as you read. */
export function ReadingProgressBar() {
  const { progress } = useReadingProgress(ARTICLE_BODY_ID);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-[68px] z-40 h-0.5">
      <div className="h-full origin-left bg-accent" style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

function ProgressRing({ progress }: { progress: number }) {
  const r = 7;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 18 18" className="size-[18px] shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="9" cy="9" r={r} fill="none" stroke="var(--border-strong)" strokeWidth="2" />
      <circle cx="9" cy="9" r={r} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - progress)} />
    </svg>
  );
}

/**
 * Contents list on a vertical track. The track fills down to where you are
 * in the article, and each section's dot fills once you reach it.
 */
function TocTrack({ toc, activeIndex, sectionProgress, className = "" }: {
  toc: TocEntry[];
  activeIndex: number;
  sectionProgress: number;
  className?: string;
}) {
  const list = useRef<HTMLOListElement>(null);
  const [layout, setLayout] = useState<{ dots: number[]; end: number }>({ dots: [], end: 0 });

  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const measure = () => setLayout({
      dots: Array.from(element.querySelectorAll<HTMLElement>(":scope > li"), (item) => item.offsetTop + DOT_OFFSET),
      end: element.offsetHeight,
    });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [toc]);

  // Fill height: between the current dot and the next one (or the track end).
  let fill = 0;
  if (sectionProgress >= 0 && layout.dots.length) {
    const i = Math.floor(sectionProgress);
    const from = layout.dots[i] ?? layout.end;
    const to = layout.dots[i + 1] ?? layout.end;
    fill = from + (to - from) * (sectionProgress - i);
  }

  return (
    <ol ref={list} className={`relative ${className}`}>
      <span aria-hidden="true" className="absolute top-0 bottom-0 left-1 w-0.5 rounded-full bg-border-strong" />
      <span aria-hidden="true" className="absolute top-0 left-1 w-0.5 rounded-full bg-accent" style={{ height: `${fill}px` }} />
      {toc.map((entry, i) => {
        const reached = i <= activeIndex;
        return (
          <li key={entry.id} className="relative">
            <span aria-hidden="true"
              className={`absolute top-[8.5px] left-[0.5px] size-[9px] rounded-full ${reached ? "bg-accent" : "bg-border-strong"} ${i === activeIndex ? "ring-[3px] ring-accent/30" : ""}`} />
            <a href={`#${entry.id}`} aria-current={i === activeIndex ? "location" : undefined}
              className={`block py-1 pr-2 leading-snug transition-colors hover:text-text aria-[current=location]:text-text ${reached ? "text-muted" : "text-dim"} ${entry.level === 3 ? "pl-8" : "pl-5"}`}>
              {entry.text}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Table of contents with reading progress. `collapsible` is the small-screen
 * version (a closed <details> above the article); otherwise it's the sticky
 * sidebar for wide screens.
 */
export function ArticleToc({ toc, collapsible = false }: { toc: TocEntry[]; collapsible?: boolean }) {
  const { progress, activeIndex, sectionProgress } = useReadingProgress(ARTICLE_BODY_ID, toc.map((entry) => entry.id));
  const percent = `${Math.round(progress * 100)}%`;
  const track = <TocTrack toc={toc} activeIndex={activeIndex} sectionProgress={sectionProgress} className={collapsible ? "mx-4 mb-3" : ""} />;

  if (collapsible) {
    return (
      <details className="group mb-10 rounded-[6px] border border-border font-mono text-[13px] lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 py-2 text-muted [&::-webkit-details-marker]:hidden">
          <ProgressRing progress={progress} />
          <span className="min-w-0 flex-1 truncate">{toc[activeIndex]?.text ?? "On this page"}</span>
          <span className="text-dim tabular-nums">{percent}</span>
          <span aria-hidden="true" className="text-dim transition-transform group-open:rotate-90">›</span>
        </summary>
        {track}
      </details>
    );
  }

  return (
    <nav aria-label="On this page" className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] overflow-y-auto font-mono text-[13px] lg:block">
      <p className="mb-2 flex justify-between text-dim">
        <span>on this page</span>
        <span className="tabular-nums">{percent}</span>
      </p>
      {track}
    </nav>
  );
}
