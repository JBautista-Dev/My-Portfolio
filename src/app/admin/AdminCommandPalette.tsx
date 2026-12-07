"use client";

import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Command = { label: string; group: "actions" | "go to"; href: string; hint?: string };

const commands: Command[] = [
  { label: "Create post", group: "actions", href: "/admin/posts/new", hint: "posts" },
  { label: "Upload image", group: "actions", href: "/admin/media/library", hint: "media" },
  { label: "Create project", group: "actions", href: "/admin/projects/new", hint: "projects" },
  { label: "Edit case study", group: "actions", href: "/admin/projects/case-study", hint: "projects" },
  { label: "View blog", group: "actions", href: "/blog", hint: "public site" },
  { label: "Posts", group: "go to", href: "/admin" },
  { label: "Projects", group: "go to", href: "/admin/projects" },
  { label: "Site content", group: "go to", href: "/admin/content" },
  { label: "Media", group: "go to", href: "/admin/media/library" },
  { label: "Analytics", group: "go to", href: "/admin/analytics" },
];

/**
 * ⌘K palette: a modal <dialog>, so focus stays inside while it's open and
 * returns to whatever opened it when it closes.
 */
export default function AdminCommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const q = query.trim().toLowerCase();
  const results = commands.filter((command) => !q || command.label.toLowerCase().includes(q) || command.hint?.includes(q));
  const active = Math.min(index, Math.max(0, results.length - 1));

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    element?.showModal();
    return () => {
      element?.close();
      opener?.focus?.();
    };
  }, []);

  function run(command: Command | undefined) {
    if (!command) return;
    onClose();
    router.push(command.href);
  }

  return (
    <dialog ref={dialog} aria-label="Command palette" onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="m-auto mt-[12vh] w-[min(600px,calc(100vw-2rem))] max-w-none overflow-hidden rounded-[6px] border border-border-strong bg-panel-a p-0 text-text shadow-[var(--shadow-float)] backdrop:bg-black/60">
      <div className="flex h-13 items-center gap-2.5 border-b border-border px-3.5">
        <MagnifyingGlassIcon aria-hidden="true" className="size-4 text-dim" />
        <input autoFocus value={query} aria-label="Search sections and actions" placeholder="Type a section or action"
          role="combobox" aria-expanded="true" aria-controls="palette-results" aria-activedescendant={results[active] ? `palette-${active}` : undefined}
          onChange={(event) => { setQuery(event.target.value); setIndex(0); }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") { event.preventDefault(); setIndex((active + 1) % Math.max(1, results.length)); }
            if (event.key === "ArrowUp") { event.preventDefault(); setIndex((active - 1 + results.length) % Math.max(1, results.length)); }
            if (event.key === "Enter") { event.preventDefault(); run(results[active]); }
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-dim" />
        <kbd>esc</kbd>
      </div>
      <ul id="palette-results" role="listbox" aria-label="Results" className="max-h-[min(420px,60vh)] overflow-y-auto p-2">
        {results.length === 0 && <li className="px-3 py-3 text-sm text-muted">Nothing matches “{query}”.</li>}
        {results.map((command, i) => {
          const heading = command.group !== results[i - 1]?.group ? command.group : null;
          return (
            <li key={command.label} role="presentation">
              {heading && <p aria-hidden="true" className="px-3 pt-2 pb-1 font-mono text-[11px] text-dim">{heading}</p>}
              <div id={`palette-${i}`} role="option" aria-selected={i === active}
                onMouseMove={() => setIndex(i)} onClick={() => run(command)}
                className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-[4px] px-3 text-sm ${i === active ? "bg-surface-soft shadow-[inset_2px_0_0_var(--accent)]" : ""}`}>
                <span className="flex-1">{command.label}</span>
                {command.hint && <span className="font-mono text-xs text-dim">{command.hint}</span>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="flex gap-4 border-t border-border px-3.5 py-2.5 font-mono text-[11.5px] text-dim">
        <span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>↵</kbd> run</span><span><kbd>esc</kbd> close</span>
      </p>
    </dialog>
  );
}
