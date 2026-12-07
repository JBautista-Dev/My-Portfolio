"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

/**
 * Site-wide theme. One setting shared by the public site and the admin:
 * stored under the "theme" localStorage key, mirrored on <html data-theme>,
 * and broadcast with a "themechange" event. The no-flash script in
 * src/app/layout.tsx applies it before first paint. Dark is the default.
 */
export type Theme = "dark" | "light";

function readTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function subscribeTheme(update: () => void) {
  window.addEventListener("themechange", update);
  return () => window.removeEventListener("themechange", update);
}

const serverTheme = (): Theme => "dark";

export function useTheme() {
  return useSyncExternalStore(subscribeTheme, readTheme, serverTheme);
}

/**
 * Reads back the geometry the UA gave a view-transition pseudo-element, in
 * snapshot containing block coordinates. Only meaningful between
 * transition.ready and the end of the transition, while the pseudo tree exists.
 */
function measurePseudo(selector: string) {
  const style = getComputedStyle(document.documentElement, selector);
  const w = parseFloat(style.width);
  const h = parseFloat(style.height);
  if (!Number.isFinite(w) || !Number.isFinite(h)) return null;
  // The group is placed with a transform, not with insets, so the translation
  // components are its offset from the block's top-left.
  // The root group is untransformed and reports "none", which DOMMatrix
  // rejects — that case is the identity, i.e. the block's own top-left.
  let x = 0;
  let y = 0;
  if (style.transform && style.transform !== "none") {
    try {
      const m = new DOMMatrixReadOnly(style.transform);
      x = m.m41;
      y = m.m42;
    } catch {
      return null;
    }
  }
  return { x, y, w, h };
}

const measureGroup = (name: string) =>
  measurePseudo(`::view-transition-group(${name})`);

/**
 * Switches the theme. With an origin (the toggle was clicked), the incoming
 * theme is revealed as a circle expanding from the button that carries the
 * `theme-toggle` class (view-transition-name: theme-toggle-button). Without
 * View Transitions, or under reduced motion, it swaps instantly.
 */
export function applyTheme(next: Theme, origin?: { x: number; y: number }) {
  // flushSync so React's re-render lands in the same frame as the attribute
  // change — otherwise the new snapshot is captured before the icon updates
  // and the difference shows up as a flicker mid-transition.
  const commit = () => {
    flushSync(() => {
      document.documentElement.setAttribute("data-theme", next);
      window.dispatchEvent(new Event("themechange"));
    });
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };

  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!origin || reduced || !document.startViewTransition) {
    commit();
    return;
  }

  const transition = document.startViewTransition(commit);

  transition.ready
    .then(() => {
      // Measure the circle from the pseudo-element tree instead of from the
      // viewport. A snapshot's clip-path resolves against the SNAPSHOT
      // CONTAINING BLOCK — the viewport grown by every piece of browser UI
      // that can retract, the mobile URL bar above all. Nothing on window or
      // documentElement reports that box, so any viewport-derived number is
      // a guess that drifts per browser and per screen. The UA does lay the
      // groups out inside that same box, though, so reading them back gives
      // the button's centre and the box's size in the exact space the
      // clip-path will be resolved in.
      const box = measureGroup("root");
      const btn = measureGroup("theme-toggle-button");
      root.dataset.themeAnim = "expand";
      if (!box || !btn || !(box.w > 0) || !(box.h > 0)) return;

      const x = btn.x + btn.w / 2;
      const y = btn.y + btn.h / 2;

      // Everything below is a RATIO of the root box, never a pixel count.
      // The lengths the groups report and the box the clip-path resolves
      // against are not guaranteed to share a scale — on mobile Chrome they
      // differ by a constant factor. Percentages divide that factor out.
      const at = `at ${(x / box.w) * 100}% ${(y / box.h) * 100}%`;

      // Reach the far corner from wherever the button sits — as a percentage,
      // which for a circle's radius resolves against sqrt(w² + h²) / sqrt(2).
      const reach = Math.hypot(Math.max(x, box.w - x), Math.max(y, box.h - y));
      const ref = Math.hypot(box.w, box.h) / Math.SQRT2;
      const r = (reach / ref) * 100;

      root.animate(
        { clipPath: [`circle(0% ${at})`, `circle(${r}% ${at})`] },
        {
          duration: 550,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          // Without a fill mode the clip-path snaps back to unclipped at the
          // end, flashing the outgoing page mid-teardown.
          fill: "forwards",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    })
    // A skipped transition rejects ready; the theme still commits.
    .catch(() => {});

  transition.finished.finally(() => {
    delete root.dataset.themeAnim;
  });
}
