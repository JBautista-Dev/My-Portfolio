import { isPostSlug } from "./blog-post";

export function analyticsPath(value: string) {
  const path = value === "/" ? value : value.replace(/\/$/, "");
  if (path === "/" || path === "/about" || path === "/blog") return path;
  if (path.startsWith("/blog/") && isPostSlug(path.slice(6))) return path;
  return null;
}

export type PortfolioAnalytics = {
  days: { day: string; views: number }[];
  pages: { path: string; title: string | null; views: number }[];
};
