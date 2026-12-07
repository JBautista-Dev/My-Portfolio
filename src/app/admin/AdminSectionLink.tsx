"use client";

import Link from "next/link";
import { useState } from "react";
import AdminLinkStatus from "./AdminLinkStatus";

export default function AdminSectionLink({ href, active, children }: { href: string; active: boolean; children: string }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      prefetch={!active && (hovered || focused)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={(event) => setFocused(event.currentTarget.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      className={`relative rounded-[5px] px-3 py-2 text-sm font-semibold ${active ? "bg-surface-soft text-accent-text" : "text-muted hover:text-text"}`}
    >
      {children}
      <AdminLinkStatus />
    </Link>
  );
}
