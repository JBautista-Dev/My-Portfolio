// Admin controls: dense (32–36px on desktop), 44px tall on touch-sized
// screens, 1px borders, the one accent for primary actions and focus.
export const inputClass = "block w-full min-w-0 rounded-[4px] border border-border-strong bg-bg px-2.5 py-2 text-[15px] text-text outline-none placeholder:text-dim focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent/25 sm:py-1.5 sm:text-sm aria-[invalid=true]:border-danger";
export const labelClass = "grid gap-1.5 text-[13px] font-semibold text-text";
export const buttonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] border border-border-strong bg-panel-a px-3 py-1.5 text-[13px] font-semibold text-text transition-colors hover:border-text disabled:cursor-not-allowed disabled:opacity-55 sm:min-h-8";
export const primaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] border border-accent bg-accent px-3 py-1.5 text-[13px] font-semibold text-accent-ink transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-55 sm:min-h-8";
import type { PostStatus } from "@/lib/blog-post";


// Only real status gets a badge: small, outlined, mono.
export const postStatusPillClass: Record<PostStatus, string> = {
  draft: "border-border-strong text-muted",
  scheduled: "border-warning text-warning",
  published: "border-accent-text text-accent-text",
};
