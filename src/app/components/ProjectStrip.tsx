"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/24/outline";
import { Children, useRef, useState, type PointerEvent, type ReactNode } from "react";

const arrowClass = "inline-flex size-11 items-center justify-center rounded-full border border-border-strong text-text transition-colors hover:bg-surface-soft";
const swipeDistance = 48;

type Drag = { pointerId: number; startX: number; active: boolean };

export default function ProjectStrip({ children }: { children: ReactNode }) {
  const slides = Children.toArray(children);
  const lastIndex = slides.length - 1;
  const [index, setIndex] = useState(0);
  const activeIndex = Math.min(index, lastIndex);
  const [dragOffset, setDragOffset] = useState(0);
  const dragRef = useRef<Drag | null>(null);
  const suppressClick = useRef(false);

  function move(direction: -1 | 1) {
    setIndex((current) => (Math.min(current, lastIndex) + direction + slides.length) % slides.length);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || lastIndex < 1) return;
    suppressClick.current = false;
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, active: false };
  }

  function dragCard(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const delta = event.clientX - drag.startX;
    if (!drag.active) {
      if (Math.abs(delta) < 6) return;
      drag.active = true;
      suppressClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    setDragOffset(Math.max(-56, Math.min(56, delta * 0.4)));
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, commit = false) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const delta = event.clientX - drag.startX;
    dragRef.current = null;
    setDragOffset(0);
    if (commit && drag.active && Math.abs(delta) >= swipeDistance) move(delta < 0 ? 1 : -1);
  }

  return (
    <div role="region" aria-label="Project cards" aria-roledescription="carousel" className="mx-auto max-w-3xl">
      <div id="project-cards" tabIndex={lastIndex > 0 ? 0 : undefined}
        onPointerDown={startDrag} onPointerMove={dragCard} onPointerUp={(event) => endDrag(event, true)}
        onPointerCancel={(event) => endDrag(event)}
        onLostPointerCapture={(event) => { if (event.target === event.currentTarget) endDrag(event); }}
        onPointerLeave={(event) => { if (!dragRef.current?.active) endDrag(event); }}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (!suppressClick.current || event.detail === 0) return;
          suppressClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        onKeyDown={(event) => {
          if (lastIndex < 1 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }}
        className={`relative isolate grid touch-pan-y justify-items-center overflow-hidden rounded-3xl py-4 sm:py-5 ${dragOffset ? "cursor-grabbing select-none" : lastIndex > 0 ? "cursor-grab" : ""}`}>
        {Children.map(slides, (slide, slideIndex) => {
          const distance = (slideIndex - activeIndex + slides.length) % slides.length;
          const active = distance === 0;
          const previous = distance === lastIndex && (lastIndex > 1 || activeIndex === 1);
          const position = active ? "z-20 shadow-xl"
            : previous ? "z-10 -translate-x-[36%] scale-[0.85] opacity-75 sm:-translate-x-[51%] md:-translate-x-[60%] md:[transform:perspective(900px)_rotateY(12deg)]"
            : distance === 1 ? "z-10 translate-x-[36%] scale-[0.85] opacity-75 sm:translate-x-[51%] md:translate-x-[60%] md:[transform:perspective(900px)_rotateY(-12deg)]"
            : "invisible scale-[0.87] opacity-0";
          return (
            <div inert={!active} aria-hidden={!active}
              style={active && dragOffset ? { translate: `${dragOffset}px 0` } : undefined}
              className={`col-start-1 row-start-1 w-[min(68vw,20rem)] min-w-0 rounded-2xl sm:w-80 ${position} ${active && dragOffset ? "" : "motion-safe:transition-[transform,translate,scale,opacity] motion-safe:duration-300"}`}>
              {slide}
            </div>
          );
        })}
      </div>
      {lastIndex > 0 && (
        <div className="mt-1 flex items-center justify-center gap-3">
          <button type="button" aria-label="Previous projects" aria-controls="project-cards"
            className={arrowClass} onClick={() => move(-1)}>
            <ArrowLeftIcon aria-hidden="true" className="size-5" />
          </button>
          <div>
            <p role="status" className="sr-only">Project {activeIndex + 1} of {slides.length}</p>
            <div aria-hidden="true" className="h-1 w-20 overflow-hidden rounded-full bg-border-strong sm:w-28">
              <div className="h-full rounded-full bg-accent motion-safe:transition-[width] motion-safe:duration-300" style={{ width: `${((activeIndex + 1) / slides.length) * 100}%` }} />
            </div>
          </div>
          <button type="button" aria-label="Next projects" aria-controls="project-cards"
            className={arrowClass} onClick={() => move(1)}>
            <ArrowRightIcon aria-hidden="true" className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
