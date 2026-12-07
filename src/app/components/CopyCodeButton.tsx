"use client";

import { useRef, useState } from "react";

/** Copies the text of the code block it sits in. */
export default function CopyCodeButton() {
  const ref = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    const code = ref.current?.closest(".code-block")?.querySelector("code")?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(code);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button ref={ref} type="button" onClick={copy}
      className="inline-flex min-h-8 items-center rounded-[4px] border border-border bg-bg px-2.5 font-mono text-xs text-muted transition-colors hover:border-border-strong hover:text-text">
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Copy failed — select the code" : "Copy code"}</span>
    </button>
  );
}
