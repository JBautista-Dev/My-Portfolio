import { supabaseUrl } from "./supabase-config";

export const portfolioMediaBucket = "portfolio-media";
export const maxPortfolioImageBytes = 4 * 1024 * 1024;
export const portfolioImageTypes = ["image/jpeg", "image/png", "image/webp"];

export type PortfolioMediaItem = { name: string; url: string; createdAt: string };
export type MediaUsage = { id: string; title: string; detail: string; href: string };
export type MediaDeletionReview = { usages: MediaUsage[]; confirmation: string };

export function isLegacyPortfolioMediaPath(path: string) {
  return /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(jpg|png|webp)$/.test(path);
}

export function isPortfolioMediaPath(path: string) {
  return path === path.trim() && (isLegacyPortfolioMediaPath(path) || /^sha256-[a-f0-9]{64}\.(jpg|png|webp)$/.test(path));
}

export function isPortfolioMediaUrl(value: string) {
  if (!supabaseUrl) return false;
  const base = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${portfolioMediaBucket}/`;
  return value.startsWith(base) && isPortfolioMediaPath(value.slice(base.length));
}
