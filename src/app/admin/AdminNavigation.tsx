"use client";

import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { signOut } from "./actions";
import AdminLinkStatus from "./AdminLinkStatus";
import AdminSessionTimer from "./AdminSessionTimer";
import { buttonClass } from "./controls";

export default function AdminNavigation({ remainingMs }: { remainingMs: number }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const postsActive = pathname === "/admin" || pathname.startsWith("/admin/posts/");
  const analyticsActive = pathname === "/admin/analytics";
  const projectsActive = pathname === "/admin/projects" || pathname.startsWith("/admin/projects/");
  const contentActive = pathname === "/admin/content";
  const mediaActive = pathname === "/admin/media/library";
  if (!postsActive && !analyticsActive && !projectsActive && !contentActive && !mediaActive) return null;

  const links = [
    { label: "Blog posts", href: "/admin", active: postsActive },
    { label: "Projects", href: "/admin/projects", active: projectsActive },
    { label: "Content", href: "/admin/content", active: contentActive },
    { label: "Media", href: "/admin/media/library", active: mediaActive },
    { label: "Analytics", href: "/admin/analytics", active: analyticsActive },
  ];

  return (
    <header className="border-b border-border bg-panel-a" onKeyDown={(event) => {
      if (event.key !== "Escape" || !menuOpen || !menuButton.current?.getClientRects().length) return;
      setMenuOpen(false);
      menuButton.current.focus();
    }}>
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-2 sm:px-6 lg:py-3">
        <button ref={menuButton} type="button" aria-controls="admin-menu" aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)} className={`${buttonClass} justify-self-start lg:hidden`}>
          {menuOpen ? <XMarkIcon aria-hidden="true" className="size-5" /> : <Bars3Icon aria-hidden="true" className="size-5" />}
          <span>Admin menu</span>
        </button>
        <div id="admin-menu"
          className={`col-span-2 row-start-2 mt-2 min-w-0 border-t border-border pt-2 lg:col-span-1 lg:col-start-1 lg:row-start-1 lg:mt-0 lg:flex lg:items-center lg:justify-between lg:gap-3 lg:border-0 lg:pt-0 ${menuOpen ? "block" : "hidden"}`}>
          <nav aria-label="Admin navigation" className="grid gap-1 lg:flex">
            {links.map(({ label, href, active }) => (
              <Link key={href} href={href} prefetch={pathname !== href}
                onClick={() => {
                  if (pathname === href && menuOpen) menuButton.current?.focus();
                  setMenuOpen(false);
                }}
                aria-current={pathname === href ? "page" : active ? "location" : undefined}
                className={`relative inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-surface-soft focus-visible:outline-offset-[-2px] ${active ? "bg-surface-soft text-accent-text" : "text-muted hover:text-text"}`}>
                {label}
                <AdminLinkStatus />
              </Link>
            ))}
          </nav>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 lg:mt-0 lg:flex-nowrap lg:border-0 lg:pt-0">
            <Link href="/" className="inline-flex min-h-11 items-center whitespace-nowrap px-3 text-sm font-medium text-muted transition-colors hover:text-text">View portfolio</Link>
            <form action={signOut}><button type="submit" className={`${buttonClass} whitespace-nowrap`}>Sign out</button></form>
          </div>
        </div>
        <div className="col-start-2 row-start-1"><AdminSessionTimer initialRemainingMs={remainingMs} /></div>
      </div>
    </header>
  );
}
