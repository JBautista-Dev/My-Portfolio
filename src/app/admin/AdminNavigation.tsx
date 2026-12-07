"use client";

import { Bars3Icon, MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ThemeToggle from "../components/ThemeToggle";
import { signOut } from "./actions";
import AdminCommandPalette from "./AdminCommandPalette";
import AdminLinkStatus from "./AdminLinkStatus";
import AdminSessionTimer from "./AdminSessionTimer";
import { buttonClass } from "./controls";

function AdminLogo() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex items-center text-[19px] leading-none select-none">
        <span className="font-bold text-text">bau</span>
        <span aria-hidden="true" className="mx-[3px] inline-block h-4 w-2.5 rounded-[4px] bg-accent" />
        <span className="text-dim">works</span>
      </span>
      <span className="border-l border-border pl-2.5 font-mono text-[11px] text-dim">Admin</span>
    </span>
  );
}

export default function AdminNavigation({ remainingMs }: { remainingMs: number }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const postsActive = pathname === "/admin" || pathname.startsWith("/admin/posts/");
  const analyticsActive = pathname === "/admin/analytics";
  const projectsActive = pathname === "/admin/projects" || pathname.startsWith("/admin/projects/");
  const contentActive = pathname === "/admin/content";
  const mediaActive = pathname === "/admin/media/library";
  const shown = postsActive || analyticsActive || projectsActive || contentActive || mediaActive;

  // ⌘K / Ctrl+K opens the palette. ⌘S / Ctrl+S presses the editor's save
  // button (any button marked data-shortcut-save on the page).
  useEffect(() => {
    if (!shown) return;
    function onKey(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      const key = event.key.toLowerCase();
      if (key === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (key === "s") {
        const save = document.querySelector<HTMLButtonElement>("[data-shortcut-save]:not(:disabled)");
        if (!save) return;
        event.preventDefault();
        save.click();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown]);

  if (!shown) return null;

  const links = [
    { label: "Posts", href: "/admin", active: postsActive },
    { label: "Projects", href: "/admin/projects", active: projectsActive },
    { label: "Site content", href: "/admin/content", active: contentActive },
    { label: "Media", href: "/admin/media/library", active: mediaActive },
    { label: "Analytics", href: "/admin/analytics", active: analyticsActive },
  ];

  const footer = (
    <div className="flex flex-col gap-2.5 border-t border-border pt-3">
      <div className="flex items-center gap-2 pl-1.5">
        <div className="min-w-0 flex-1 font-mono"><AdminSessionTimer initialRemainingMs={remainingMs} /></div>
        <ThemeToggle className="hidden size-8 shrink-0 items-center justify-center rounded-[5px] border border-border-strong bg-panel-a text-text hover:border-text lg:flex" iconClassName="size-4" />
      </div>
      <form action={signOut}><button type="submit" className={`${buttonClass} w-full`}>Sign out</button></form>
    </div>
  );

  return (
    <>
      <aside
        aria-label="Admin"
        className="sticky top-0 z-40 border-b border-border bg-panel-a lg:flex lg:h-dvh lg:w-58 lg:shrink-0 lg:flex-col lg:gap-4 lg:border-r lg:border-b-0 lg:px-3 lg:py-4"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !menuOpen || !menuButton.current?.getClientRects().length) return;
          setMenuOpen(false);
          menuButton.current.focus();
        }}
      >
        <div className="flex h-15 items-center gap-1.5 px-4 lg:h-auto lg:px-1.5 lg:py-1">
          <Link href="/admin" aria-label="Admin home" className="mr-auto flex min-h-11 items-center lg:min-h-8"><AdminLogo /></Link>
          <button type="button" aria-label="Jump to section or action" onClick={() => setPaletteOpen(true)}
            className="flex size-11 items-center justify-center rounded-[5px] border border-border text-text lg:hidden">
            <MagnifyingGlassIcon aria-hidden="true" className="size-4.5" />
          </button>
          <ThemeToggle className="flex size-11 items-center justify-center rounded-[5px] border border-border text-text lg:hidden" iconClassName="size-4.5" />
          <button ref={menuButton} type="button" aria-controls="admin-menu" aria-expanded={menuOpen} aria-label={menuOpen ? "Close admin menu" : "Open admin menu"}
            onClick={() => setMenuOpen(!menuOpen)} className="flex size-11 items-center justify-center rounded-[5px] border border-border text-text lg:hidden">
            {menuOpen ? <XMarkIcon aria-hidden="true" className="size-4.5" /> : <Bars3Icon aria-hidden="true" className="size-4.5" />}
          </button>
        </div>

        <button type="button" onClick={() => setPaletteOpen(true)}
          className="hidden h-8 items-center justify-between gap-2 rounded-[5px] border border-border-strong bg-bg px-2.5 text-[13px] text-dim transition-colors hover:border-text lg:flex">
          <span className="flex items-center gap-2"><MagnifyingGlassIcon aria-hidden="true" className="size-3.5" />Jump to…</span>
          <kbd>⌘K</kbd>
        </button>

        <div id="admin-menu" className={`border-t border-border px-4 pb-4 lg:flex lg:flex-1 lg:flex-col lg:border-0 lg:p-0 ${menuOpen ? "block" : "hidden"}`}>
          <nav aria-label="Admin navigation" className="grid gap-0.5 pt-2 lg:pt-0">
            {links.map(({ label, href, active }) => (
              <Link key={href} href={href} prefetch={pathname !== href}
                onClick={() => {
                  if (pathname === href && menuOpen) menuButton.current?.focus();
                  setMenuOpen(false);
                }}
                aria-current={pathname === href ? "page" : active ? "location" : undefined}
                className={`relative flex min-h-11 items-center rounded-[4px] px-2.5 text-sm transition-colors hover:bg-surface-soft hover:text-text focus-visible:outline-offset-[-2px] lg:min-h-8 ${active ? "bg-surface-soft text-text shadow-[inset_2px_0_0_var(--accent)]" : "text-muted"}`}>
                {label}
                <AdminLinkStatus />
              </Link>
            ))}
            <Link href="/blog" className="flex min-h-11 items-center rounded-[4px] px-2.5 text-sm text-muted transition-colors hover:bg-surface-soft hover:text-text lg:mt-1 lg:min-h-8">View blog ↗</Link>
          </nav>
          <div className="mt-3 lg:mt-auto">{footer}</div>
        </div>
      </aside>
      {paletteOpen && <AdminCommandPalette onClose={() => setPaletteOpen(false)} />}
    </>
  );
}
