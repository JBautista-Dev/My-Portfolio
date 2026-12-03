export const postLimits = { title: 140, slug: 100, excerpt: 320, body: 30000 };
export const draftInputLimits = { topic: 200, notes: 6000, sources: 5, sourceUrl: 2048 };
export const blogImagePromptLimit = 1000;
export const blogImageCountLimit = 3;
export const blogImageAltLimit = 200;
export const blogImageSizes = { banner: "1536x864", content: "1536x1024" } as const;
export type BlogImagePlacement = keyof typeof blogImageSizes;
export type BlogDraftReview = { notes: string[]; usedReferences: boolean; linksNeedReview: boolean };

const blogCostFormat = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: 4, maximumFractionDigits: 4,
});

export function formatBlogCost(costUsd: number) {
  return `${costUsd > 0 && costUsd < 0.0001 ? "<$0.0001" : blogCostFormat.format(costUsd)} USD`;
}
export const blogTimeZone = "Asia/Manila";
export const blogVisibilityKeys = {
  menu: "header.blog_menu_enabled",
  redirect: "blog.redirect_home_when_hidden",
};
export type BlogVisibilitySetting = keyof typeof blogVisibilityKeys;

export type PostStatus = "draft" | "scheduled" | "published";

export const postStatusLabels: Record<PostStatus, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  published: "Published",
};

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  banner_url: string | null;
  banner_alt: string;
  status: PostStatus;
  published_at: string | null;
  scheduled_at: string | null;
  updated_at: string;
};

const postDate = new Intl.DateTimeFormat("en-PH", {
  timeZone: blogTimeZone,
  dateStyle: "medium",
});

const postDateTime = new Intl.DateTimeFormat("en-PH", {
  timeZone: blogTimeZone,
  dateStyle: "medium",
  timeStyle: "short",
});

const scheduleFields = new Intl.DateTimeFormat("sv-SE", {
  timeZone: blogTimeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatPostDate(value: string) {
  return postDate.format(new Date(value));
}

export function formatPostDateTime(value: string) {
  return postDateTime.format(new Date(value));
}

export function toScheduleInput(value: string | null) {
  return value ? scheduleFields.format(new Date(value)).replace(" ", "T") : "";
}

export function readScheduleInput(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;

  const date = new Date(`${value}:00+08:00`);
  if (!Number.isFinite(date.getTime()) || toScheduleInput(date.toISOString()) !== value) return null;

  return date;
}

export function toPostSlug(title: string) {
  return title.normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, postLimits.slug)
    .replace(/-+$/, "");
}

export function isPostSlug(slug: string) {
  return slug.length <= postLimits.slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function isPostId(id: string) {
  return /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id);
}

export function escapeMarkdownLabel(value: string) {
  return value.replace(/\s+/g, " ").trim().replace(/[\\[\]`*_<>!]/g, "\\$&");
}
