import { supabaseUrl } from "./supabase-config";

export const portfolioMediaBucket = "portfolio-media";
export const maxPortfolioImageBytes = 4 * 1024 * 1024;
export const portfolioImageTypes = ["image/jpeg", "image/png", "image/webp"];

export function isPortfolioMediaUrl(value: string) {
  if (!supabaseUrl) return false;
  const base = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${portfolioMediaBucket}/`;
  return value.startsWith(base) && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(jpg|png|webp)$/.test(value.slice(base.length));
}
