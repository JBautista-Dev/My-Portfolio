"use client";

import Image from "next/image";
import { PlayIcon } from "@heroicons/react/24/solid";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Content } from "@/lib/types";

const views = ["listing", "detail"] as const;
type ViewId = (typeof views)[number];

export default function MayaDealsPreview({ content }: { content: Content }) {
  const panel = useRef<HTMLFieldSetElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [player, setPlayer] = useState<{ view: ViewId; clip: string; poster: string } | null>(null);
  const [failed, setFailed] = useState<ViewId | null>(null);

  function showPoster() {
    setPlayer(null);
    setFailed(null);
  }

  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const smallScreen = window.matchMedia("(max-width: 767px)");
    smallScreen.addEventListener("change", showPoster);
    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting) showPoster();
        })
      : null;
    observer?.observe(element);
    return () => {
      observer?.disconnect();
      smallScreen.removeEventListener("change", showPoster);
    };
  }, []);

  function play(view: ViewId) {
    const layout = window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop";
    const clip = content[`work.${view}_${layout}_video`];
    if (!clip) return;
    // Keep play() within the tap gesture, including on mobile Safari.
    flushSync(() => {
      setFailed(null);
      setPlayer({ view, clip, poster: content[`work.${view}_${layout}_poster`] });
    });
    const element = video.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    void element.play().catch(() => {
      if (video.current === element) {
        setFailed(view);
        setPlayer(null);
      }
    });
  }

  return (
    <fieldset ref={panel} className="case-preview grid min-w-0 content-start gap-y-4 border-0 p-0">
      <legend className="sr-only">{content["work.preview_label"]}</legend>
      <div className="case-switch">
        {views.map((view, index) => (
          <label key={view}>
            <input className="sr-only" type="radio" name="maya-preview" value={view}
              defaultChecked={index === 0} onChange={showPoster} />
            <span>{content[`work.${view}_label`]}</span>
          </label>
        ))}
      </div>
      {views.map((view) => {
        const label = content[`work.${view}_label`];
        const alt = content[`work.${view}_alt`];
        const desktopPoster = content[`work.${view}_desktop_poster`];
        const mobilePoster = content[`work.${view}_mobile_poster`];
        return (
          <div key={view} data-view={view}
            className="case-window relative mx-auto w-full overflow-hidden rounded-[6px] border border-border bg-panel-b">
            {player?.view === view ? (
              <video ref={video} src={player.clip} poster={player.poster || undefined}
                aria-label={`Scrolling preview. ${alt}`} tabIndex={0} muted playsInline loop controls className="block h-full w-full" />
            ) : (
              <>
                {(desktopPoster || mobilePoster) && <picture>
                  {mobilePoster && <source media="(max-width: 767px)" srcSet={mobilePoster} />}
                  <Image unoptimized src={desktopPoster || mobilePoster} alt={alt}
                    width={2400} height={1470} className="block h-auto w-full" />
                </picture>}
                <button type="button" onClick={() => play(view)} aria-label={`Play ${label} preview`}
                  className="case-play absolute inset-0 flex cursor-pointer items-end justify-start p-3 focus-visible:outline-offset-[-4px]">
                  <span className="inline-flex min-h-10 items-center gap-2 rounded-[4px] border border-border-strong bg-bg px-3 font-mono text-[13px] text-text" aria-hidden="true">
                    <PlayIcon className="size-3.5" /> Play preview
                  </span>
                </button>
                {failed === view && (
                  <p role="alert" className="pointer-events-none absolute inset-x-0 top-0 border-b border-border bg-bg p-2 text-center text-sm text-text">
                    {content["work.preview_error"]}
                  </p>
                )}
              </>
            )}
          </div>
        );
      })}
    </fieldset>
  );
}
