"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Project } from "@/lib/types";
import { ProjectCover } from "./ProjectImage";
import ProjectRow from "./ProjectRow";

function projectKey(project: Project) {
  return String(project.id ?? project.href);
}

type Swap = { motions: Animation[]; layers: HTMLElement[] };

function disposeSwap(swap: Swap | null) {
  swap?.layers.forEach((layer) => layer.remove());
  swap?.motions.forEach((motion) => motion.cancel());
}

function captureCard(source: HTMLElement, host: HTMLElement) {
  const face = source.cloneNode(true) as HTMLElement;
  const image = source.querySelector("img");
  const clonedImage = face.querySelector("img");
  if (image?.complete && image.naturalWidth > 0 && image.currentSrc && clonedImage) {
    clonedImage.removeAttribute("srcset");
    clonedImage.removeAttribute("sizes");
    clonedImage.src = image.currentSrc;
  }
  Object.assign(face.style, { position: "absolute", inset: "0", width: "100%", height: "100%", overflow: "hidden" });
  const bounds = source.getBoundingClientRect();
  const origin = host.getBoundingClientRect();
  const rect = { left: bounds.left - origin.left, top: bounds.top - origin.top, width: bounds.width, height: bounds.height };
  return { face, rect, radius: getComputedStyle(source).borderRadius };
}

function animateCard(host: HTMLElement, source: ReturnType<typeof captureCard>, destination: ReturnType<typeof captureCard>, incoming: boolean) {
  const { rect: start } = source;
  const { rect: target } = destination;
  const x = target.left - start.left;
  const y = target.top - start.top;
  const width = target.width - start.width;
  const height = target.height - start.height;

  const layer = document.createElement("div");
  layer.dataset.projectFlight = incoming ? "incoming" : "returning";
  layer.setAttribute("aria-hidden", "true");
  layer.setAttribute("inert", "");
  Object.assign(layer.style, {
    position: "absolute",
    pointerEvents: "none",
    zIndex: incoming ? "2" : "1",
    top: `${start.top}px`,
    left: `${start.left}px`,
    width: `${start.width}px`,
    height: `${start.height}px`,
    borderRadius: source.radius,
    background: "var(--panel-a)",
    overflow: "hidden",
  });
  layer.append(source.face, destination.face);
  host.append(layer);

  const timing: KeyframeAnimationOptions = {
    duration: incoming ? 590 : 625,
    delay: incoming ? 35 : 0,
    easing: "cubic-bezier(0.25, 0.55, 0.3, 1)",
    fill: "both",
  };
  source.face.animate([{ opacity: 1 }, { opacity: 1, offset: 0.28 }, { opacity: 0, offset: 0.73 }, { opacity: 0 }], timing);
  destination.face.animate([{ opacity: 0 }, { opacity: 0, offset: 0.28 }, { opacity: 1, offset: 0.73 }, { opacity: 1 }], timing);
  const motion = layer.animate([
    { transform: "translate(0, 0)", width: `${start.width}px`, height: `${start.height}px`, borderRadius: source.radius, boxShadow: "0 8px 18px rgb(0 0 0 / 0.16)", offset: 0 },
    {
      transform: `translate(${x * 0.52}px, ${y * 0.52 + (incoming ? -55 : 36)}px) rotate(${incoming ? -6 : 5}deg)`,
      width: `${start.width + width * 0.48}px`,
      height: `${start.height + height * 0.48}px`,
      boxShadow: "0 18px 38px rgb(0 0 0 / 0.3)",
      offset: 0.48,
    },
    {
      transform: `translate(${x * 1.015}px, ${y * 1.015}px) rotate(${incoming ? 0.7 : -0.5}deg)`,
      width: `${target.width * 1.012}px`,
      height: `${target.height * 1.012}px`,
      offset: 0.85,
    },
    {
      transform: `translate(${x}px, ${y}px)`,
      width: `${target.width}px`,
      height: `${target.height}px`,
      boxShadow: "0 0 0 transparent",
      borderRadius: destination.radius,
      offset: 1,
    },
  ], timing);
  return { layer, motion };
}

export default function ProjectShowcase({ projects }: { projects: Project[] }) {
  const [selection, setSelection] = useState<{ selectedKey?: string; choiceKeys: string[]; showPreviewLink?: boolean }>({ choiceKeys: [] });
  const [flight, setFlight] = useState<{ returningKey?: string } | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const flightHostRef = useRef<HTMLDivElement>(null);
  const choicesRef = useRef<HTMLUListElement>(null);
  const nextFocus = useRef<number | null>(null);
  const swapRef = useRef<Swap | null>(null);
  const projectsByKey = new Map(projects.map((project) => [projectKey(project), project]));
  const activeProject = projectsByKey.get(selection.selectedKey ?? "") ?? projects[0];

  useEffect(() => () => {
    const swap = swapRef.current;
    swapRef.current = null;
    disposeSwap(swap);
  }, []);

  useEffect(() => {
    if (nextFocus.current === null) return;
    const buttons = choicesRef.current?.querySelectorAll("button");
    if (buttons?.length) buttons[Math.min(nextFocus.current, buttons.length - 1)].focus({ preventScroll: true });
    nextFocus.current = null;
  }, [activeProject]);

  if (!activeProject) return null;

  const activeKey = projectKey(activeProject);
  const choices = Array.from(new Set([...selection.choiceKeys, ...projectsByKey.keys()])).flatMap((key) => {
    const project = projectsByKey.get(key);
    return project && key !== activeKey ? [project] : [];
  });

  function selectProject(index: number, button: HTMLButtonElement, fromKeyboard: boolean) {
    const preview = previewRef.current;
    const flightHost = flightHostRef.current;
    const previewCard = preview?.querySelector<HTMLElement>("[data-project-card]");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = previewCard?.getBoundingClientRect();
    const previewInView = target && target.bottom > 92 && target.top < window.innerHeight - 100;

    const previousSwap = swapRef.current;
    swapRef.current = null;
    disposeSwap(previousSwap);
    if (fromKeyboard) nextFocus.current = index;
    const nextSelection = {
      selectedKey: projectKey(choices[index]),
      choiceKeys: [...choices.filter((_, choiceIndex) => choiceIndex !== index).map(projectKey), activeKey],
      showPreviewLink: !previewInView || target.top < 92,
    };

    if (!flightHost || !previewCard || !previewInView || reducedMotion || !button.animate) {
      setSelection(nextSelection);
      setFlight(null);
      return;
    }

    const incoming = captureCard(button, flightHost);
    const outgoing = captureCard(previewCard, flightHost);
    const oldPositions = new Map(Array.from(choicesRef.current?.children ?? [], (row) => [row, row.getBoundingClientRect().top]));

    flushSync(() => {
      setSelection(nextSelection);
      setFlight({});
    });

    const arrival = animateCard(flightHost, incoming, captureCard(previewCard, flightHost), true);
    const swap: Swap = { motions: [arrival.motion], layers: [arrival.layer] };
    const returnButton = choicesRef.current?.lastElementChild?.querySelector("button");
    const returnTarget = returnButton?.getBoundingClientRect();
    if (returnButton && returnTarget && returnTarget.top < window.innerHeight && returnTarget.bottom > 0) {
      const returning = animateCard(flightHost, outgoing, captureCard(returnButton, flightHost), false);
      swap.motions.push(returning.motion);
      swap.layers.push(returning.layer);
      setFlight({ returningKey: activeKey });
    }

    for (const row of Array.from(choicesRef.current?.children ?? [])) {
      const oldTop = oldPositions.get(row);
      if (oldTop === undefined) continue;
      const shift = oldTop - row.getBoundingClientRect().top;
      if (shift) {
        swap.motions.push(row.animate([{ transform: `translateY(${shift}px)` }, { transform: "translateY(0)" }],
          { duration: 350, easing: "cubic-bezier(0.22, 0.75, 0.3, 1)" }));
      }
    }

    swapRef.current = swap;
    void Promise.allSettled(swap.motions.map((motion) => motion.finished)).then(() => {
      if (swapRef.current !== swap) return;
      swapRef.current = null;
      // Reveal the real cards before removing the animated copies.
      flushSync(() => setFlight(null));
      disposeSwap(swap);
    });
  }

  return (
    <div className={`relative grid items-start gap-6 [overflow-anchor:none] ${choices.length ? "md:grid-cols-[minmax(0,5fr)_minmax(0,3fr)] md:gap-10" : ""}`}>
      <div ref={flightHostRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-30" />
      <div id="project-preview" ref={previewRef} className={`min-w-0 scroll-mt-24 ${flight ? "[&_[data-project-card]]:opacity-0" : ""}`}>
        <ProjectRow project={activeProject} />
      </div>
      {choices.length > 0 && (
        <>
          <span role="status" className="sr-only">Showing {activeProject.title}</span>
          <ul ref={choicesRef} aria-label="Choose a project" className="grid min-w-0 border-t border-border">
            {choices.map((project, index) => (
              <li key={projectKey(project)}>
                <button type="button" aria-controls="project-preview"
                  onClick={(event) => selectProject(index, event.currentTarget, event.detail === 0)}
                  className={`grid w-full min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 rounded-[4px] border-b border-border bg-bg px-2 py-3 text-left transition-colors hover:bg-surface-soft lg:grid-cols-[6.5rem_minmax(0,1fr)] lg:gap-4 ${flight?.returningKey === projectKey(project) ? "opacity-0" : ""}`}>
                  <ProjectCover project={project} sizes="(min-width: 1024px) 120px, 88px" className="rounded-[4px] border border-border" />
                  <span className="text-[15px] leading-snug font-semibold [overflow-wrap:anywhere] sm:text-base">{project.title}</span>
                </button>
              </li>
            ))}
          </ul>
          {selection.showPreviewLink && (
            <a href="#project-preview" className="inline-flex min-h-11 items-center justify-self-start font-mono text-[13px] text-accent-text underline underline-offset-4 md:hidden">
              ↑ View selected project
            </a>
          )}
        </>
      )}
    </div>
  );
}
