"use client";

import { useLinkStatus } from "next/link";

export default function AdminLinkStatus() {
  const { pending } = useLinkStatus();
  if (!pending) return null;

  return (
    <span role="status" className="pointer-events-none absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-accent-text motion-safe:animate-pulse">
      <span className="sr-only">Loading admin…</span>
    </span>
  );
}
