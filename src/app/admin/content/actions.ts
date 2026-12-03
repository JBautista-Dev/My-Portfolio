"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getBlogAdmin } from "@/lib/admin-auth";
import { contentDefaults } from "@/lib/content-defaults";
import { editableContentSections, isSiteLink, isSiteMedia, siteCollections, siteFieldLimit, type SiteCollection, type SiteCollectionRow, type SiteContentSection } from "@/lib/site-editor";

type ContentFormState = { saved?: boolean; error?: string };

function refreshPortfolio() {
  updateTag("content");
  revalidatePath("/", "layout");
}

export async function saveSiteCopy(section: SiteContentSection, form: FormData): Promise<ContentFormState> {
  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return { error: "Sign in as a portfolio admin to save content." };
  if (!Object.hasOwn(editableContentSections, section)) return { error: "Choose a valid content section." };

  const changes = [];
  for (const [key, , group, label, kind] of contentDefaults) {
    if (group !== section || !form.has(key)) continue;
    const value = form.get(key);
    if (typeof value !== "string") return { error: `${label} is too long.` };
    const normalized = kind === "terminal" ? value.replace(/\r\n?/g, "\n") : value;
    if (normalized.length > siteFieldLimit(kind)) return { error: `${label} is too long.` };
    const text = kind === "terminal" ? normalized : normalized.trim();
    if (text && kind === "link" && !isSiteLink(text)) return { error: `${label} needs a valid link.` };
    if (text && kind === "project" && !/^[1-9][0-9]*$/.test(text)) return { error: "Choose a featured project from the list." };
    if (text && (kind === "image" || kind === "video") && !isSiteMedia(text)) return { error: `${label} needs an HTTPS URL or a local asset path.` };
    if (text && kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return { error: "Enter a valid public contact email." };
    changes.push({ key, value: text, section: group, label });
  }

  if (!changes.length) return { error: "Edit a field before saving." };
  const { error } = await admin.client.from("site_content").upsert(changes, { onConflict: "key" });
  if (error) {
    console.error("Could not save portfolio copy:", error.code);
    return { error: "Content could not be saved. Check that the site editor migration has been applied." };
  }

  refreshPortfolio();
  return { saved: true };
}

function readList(form: FormData, field: string): unknown[] | null {
  const serialized = form.get(field);
  if (typeof serialized !== "string") return null;
  try {
    const rows: unknown = JSON.parse(serialized);
    return Array.isArray(rows) && rows.length <= 200 ? rows : null;
  } catch {
    return null;
  }
}

export async function saveSiteCollection(collection: SiteCollection, form: FormData): Promise<ContentFormState> {
  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return { error: "Sign in as a portfolio admin to save this list." };
  if (!Object.hasOwn(siteCollections, collection)) return { error: "Choose a valid content list." };

  const expected = readList(form, "expected");
  const submitted = readList(form, "entries") as SiteCollectionRow[] | null;
  if (!expected || !submitted) return { error: "This list could not be read. Reload and try again." };

  const field = siteCollections[collection].field;
  const entries: SiteCollectionRow[] = [];
  for (const item of submitted) {
    if (!item || (item.id !== null && !Number.isSafeInteger(item.id))) return { error: "This list contains an invalid item." };
    const label = typeof item[field] === "string" ? item[field].trim() : "";
    if (!label || label.length > 100) return { error: `Enter a ${siteCollections[collection].label.toLowerCase()} of up to 100 characters for each item.` };

    const entry = { id: item.id, [field]: label } as SiteCollectionRow;
    if (collection === "skills") {
      if (item.category !== "core" && item.category !== "working") return { error: "Choose a category for each skill." };
      entry.category = item.category;
    }
    if (collection === "nav_links" || collection === "social_links") {
      const href = typeof item.href === "string" ? item.href.trim() : "";
      if (href.length > 2048 || !isSiteLink(href)) return { error: `Enter a valid link for ${label}.` };
      entry.href = href;
    }
    entries.push(entry);
  }

  const { data, error } = await admin.client.rpc("save_site_collection", { collection, expected, entries });
  if (error) {
    console.error("Could not save portfolio list:", error.code);
    return { error: "The list could not be saved. Check that the site editor migration has been applied." };
  }
  if (data !== true) return { error: "This list changed since you opened it. Reload the page before saving again." };

  refreshPortfolio();
  return { saved: true };
}
