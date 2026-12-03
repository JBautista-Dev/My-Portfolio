"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "./actions";
import AdminLinkStatus from "./AdminLinkStatus";
import AdminSessionTimer from "./AdminSessionTimer";
import { buttonClass } from "./controls";

export default function AdminNavigation({ remainingMs }: { remainingMs: number }) {
  const pathname = usePathname();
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
    <header className="border-b border-border bg-panel-a">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-6 py-3">
        <nav aria-label="Admin navigation" className="flex flex-wrap items-center gap-1 sm:gap-2">
          {links.map(({ label, href, active }) => (
            <Link key={href} href={href} prefetch={pathname !== href}
              aria-current={pathname === href ? "page" : active ? "location" : undefined}
              className={`relative inline-flex min-h-11 items-center rounded-lg px-3.5 text-sm font-semibold transition-colors hover:bg-surface-soft ${active ? "bg-surface-soft text-accent-text" : "text-muted hover:text-text"}`}>
              {label}
              <AdminLinkStatus />
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <AdminSessionTimer initialRemainingMs={remainingMs} />
          <Link href="/" className="inline-flex min-h-11 items-center px-3 text-sm font-medium text-muted transition-colors hover:text-text">View portfolio</Link>
          <form action={signOut}><button type="submit" className={buttonClass}>Sign out</button></form>
        </div>
      </div>
    </header>
  );
}
