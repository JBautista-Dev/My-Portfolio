"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { applyTheme } from "@/lib/theme";
import type { LinkItem } from "@/lib/types";

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

export default function HeaderClient({
  navLinks,
  brand,
  ctaLabel,
  ctaHref,
  floatingContact,
}: {
  navLinks: LinkItem[];
  brand: { prefix: string; suffix: string; image: string };
  ctaLabel: string;
  ctaHref: string;
  floatingContact: React.ReactNode;
}) {
  const pathname = usePathname();
  const [active, setActive] = useState<string>("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    document
      .querySelectorAll("section[id]")
      .forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [pathname]);

  // "t" toggles the theme, revealed from the floating toggle button.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "t" || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      const button = document.querySelector<HTMLElement>("[data-site-theme-toggle]");
      const r = button?.getBoundingClientRect();
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      applyTheme(next, r && { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function renderCta(className: string, onLinkClick?: () => void) {
    if (!ctaLabel || !ctaHref) return null;
    if (ctaHref === "/#contact") {
      return (
        <button type="button" popoverTarget="contact-chat" popoverTargetAction="show" className={className}>
          {ctaLabel}
        </button>
      );
    }
    return <a href={ctaHref} onClick={onLinkClick} className={className}>{ctaLabel}</a>;
  }

  const isCurrent = (href: string) => href === `/#${active}` || (href !== "/" && !href.includes("#") && pathname.startsWith(href));

  return (
    <>
    <a href="#main" className="skip-link rounded-[5px] bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink">Skip to content</a>
    <header className="sticky top-0 z-50 w-full border-b border-border bg-[var(--nav-bg)]">
      <div className="mx-auto flex h-[68px] max-w-[1264px] items-center gap-6 px-4 sm:px-8">
        <Link href="/" onClick={() => setOpen(false)} aria-label={`${brand.prefix}${brand.suffix} home`.trim()} className="flex min-h-11 items-center py-2">
          <Logo {...brand} />
        </Link>

        <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Main navigation">
          {navLinks.map(({ label, href }) => (
            <a
              key={`${label}:${href}`}
              href={href}
              aria-current={isCurrent(href) ? "page" : undefined}
              className="rounded-[5px] px-3 py-2.5 text-[15px] text-muted transition-colors hover:text-text aria-[current=page]:text-text"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {renderCta("inline-flex min-h-10 items-center rounded-[5px] bg-accent px-3.5 text-sm font-semibold text-accent-ink transition-colors hover:brightness-110")}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((p) => !p)}
            className="flex size-11 items-center justify-center rounded-[5px] border border-border text-text md:hidden"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-[18px]" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="flex flex-col border-t border-border bg-[var(--nav-bg)] px-4 pb-3 md:hidden"
        >
          {navLinks.map(({ label, href }) => (
            <a
              key={`${label}:${href}`}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={isCurrent(href) ? "page" : undefined}
              className="flex min-h-12 items-center border-b border-border text-base text-muted transition-colors last:border-0 hover:text-text aria-[current=page]:text-text"
            >
              {label}
            </a>
          ))}
        </nav>
      )}
    </header>

    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-50 flex flex-col items-center gap-2 sm:bottom-6 sm:right-6">
      {floatingContact}
      <ThemeToggle
        className="flex size-14 items-center justify-center rounded-full border border-border-strong bg-panel-a text-text shadow-[var(--shadow-float)] hover:border-text"
      />
    </div>
    </>
  );
}
