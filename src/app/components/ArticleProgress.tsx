"use client";

import type { TocEntry } from "@/lib/blog-headings";
import { useReadingProgress } from "./useReadingProgress";

export const ARTICLE_BODY_ID = "article-body";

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

function TocList({ toc, activeId, className = "" }: { toc: TocEntry[]; activeId: string | null; className?: string }) {
  return (
    <ol className={`border-l border-border ${className}`}>
      {toc.map((entry) => (
        <li key={entry.id}>
          <a href={`#${entry.id}`} aria-current={entry.id === activeId ? "location" : undefined}
            className={`-ml-px block border-l-2 border-transparent py-1 pr-2 leading-snug text-muted transition-colors hover:border-border-strong hover:text-text aria-[current=location]:border-accent aria-[current=location]:text-text ${entry.level === 3 ? "pl-6" : "pl-3"}`}>
            {entry.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

/**
 * Table of contents with a progress ring. `collapsible` is the small-screen
 * version (a closed <details> above the article); otherwise it's the sticky
 * sidebar for wide screens.
 */
export function ArticleToc({ toc, collapsible = false }: { toc: TocEntry[]; collapsible?: boolean }) {
  const { progress, activeId } = useReadingProgress(ARTICLE_BODY_ID, toc.map((entry) => entry.id));
  const percent = `${Math.round(progress * 100)}%`;
  const current = toc.find((entry) => entry.id === activeId)?.text;

  if (collapsible) {
    return (
      <details className="group mb-10 rounded-[6px] border border-border font-mono text-[13px] lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 py-2 text-muted [&::-webkit-details-marker]:hidden">
          <ProgressRing progress={progress} />
          <span className="min-w-0 flex-1 truncate">{current ?? "On this page"}</span>
          <span className="text-dim tabular-nums">{percent}</span>
          <span aria-hidden="true" className="text-dim transition-transform group-open:rotate-90">›</span>
        </summary>
        <TocList toc={toc} activeId={activeId} className="mx-4 mb-3" />
      </details>
    );
  }

  return (
    <nav aria-label="On this page" className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] overflow-y-auto font-mono text-[13px] lg:block">
      <p className="mb-2 flex items-center gap-2.5 text-dim">
        <ProgressRing progress={progress} />
        <span className="flex-1">on this page</span>
        <span className="tabular-nums">{percent}</span>
      </p>
      <TocList toc={toc} activeId={activeId} />
    </nav>
  );
}
