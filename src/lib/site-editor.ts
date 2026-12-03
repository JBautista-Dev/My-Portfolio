import type { ContentFieldKind } from "./content-defaults";
import { isPortfolioMediaUrl } from "./portfolio-media";
import type { LinkItem } from "./types";

export const siteContentSections = {
  hero: "Homepage", about: "About",
  contact: "Contact", header: "Header", footer: "Footer", blog: "Blog page", seo: "Search metadata",
};

export const editableContentSections = {
  ...siteContentSections,
  work: "Featured case study",
  preview: "Case study media",
};
export type SiteContentSection = keyof typeof editableContentSections;

export const siteCollections = {
  marquee_items: { title: "Scrolling text", field: "label", label: "Text" },
  skills: { title: "Skills", field: "name", label: "Skill" },
  nav_links: { title: "Menu links", field: "label", label: "Label" },
  social_links: { title: "Social links", field: "label", label: "Label" },
} as const;
export type SiteCollection = keyof typeof siteCollections;
export type SiteCollectionRow = { id: number | null; label?: string; name?: string; href?: string; category?: string };

export const collectionForSection: Partial<Record<SiteContentSection, SiteCollection>> = {
  hero: "marquee_items", about: "skills", header: "nav_links", contact: "social_links",
};

export function siteCollectionMarker(collection: SiteCollection) {
  return `cms.${collection}`;
}

export function orderLegacyNavigation<T extends LinkItem>(links: T[]) {
  const result = [...links];
  const projects = result.findIndex(({ href }) => href === "#projects" || href === "/#projects");
  const about = result.findIndex(({ href }) => href === "#about" || href === "/#about");
  if (about >= 0 && about < projects) [result[about], result[projects]] = [result[projects], result[about]];
  return result;
}

export function siteFieldLimit(kind: ContentFieldKind = "text") {
  if (kind === "textarea" || kind === "terminal") return 10000;
  if (kind === "skill-heading") return 643;
  if (kind === "link" || kind === "image" || kind === "video" || kind === "project") return 2048;
  if (kind === "email") return 254;
  return 320;
}

export function isSiteLink(value: string) {
  if (/[\s\\]/.test(value)) return false;
  if (/^\/(?!\/)/.test(value) || /^#[a-z0-9_-]+$/i.test(value)) return true;
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password && ["https:", "http:", "mailto:", "tel:"].includes(url.protocol);
}

export function isSiteMedia(value: string) {
  if (/[\s\\]/.test(value)) return false;
  return isPortfolioMediaUrl(value) || /^\/(?!\/)/.test(value) || (value.startsWith("https://") && isSiteLink(value));
}
