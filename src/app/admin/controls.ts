export const inputClass = "block w-full min-w-0 rounded-lg border border-border-soft bg-bg px-3.5 py-2.5 text-base text-text outline-none placeholder:text-dim focus-visible:border-accent-text";
export const labelClass = "grid gap-1.5 text-sm font-medium text-text";
export const buttonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border-soft px-4 py-2 text-sm font-semibold text-text transition-colors hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-55";
export const primaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-accent-ink transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-55";
import type { PostStatus } from "@/lib/blog-post";


export const postStatusPillClass: Record<PostStatus, string> = {
  draft: "border-gray-300 bg-gray-100 text-gray-800 [[data-theme=dark]_&]:border-gray-600 [[data-theme=dark]_&]:bg-gray-800 [[data-theme=dark]_&]:text-gray-200",
  scheduled: "border-yellow-300 bg-yellow-100 text-yellow-900 [[data-theme=dark]_&]:border-yellow-700 [[data-theme=dark]_&]:bg-yellow-950 [[data-theme=dark]_&]:text-yellow-200",
  published: "border-green-300 bg-green-100 text-green-900 [[data-theme=dark]_&]:border-green-700 [[data-theme=dark]_&]:bg-green-950 [[data-theme=dark]_&]:text-green-200",
};
