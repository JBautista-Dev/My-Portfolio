"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getBlogAdmin } from "@/lib/admin-auth";
import { isMissingProjectImageSetting, isProjectId, projectLimits } from "@/lib/admin-project";
import { isPortfolioMediaUrl } from "@/lib/portfolio-media";
import { isProjectImageFit, isProjectImagePosition } from "@/lib/project-image-settings";
import type { Project } from "@/lib/types";

type FormState = { error?: string };
type ProjectImages = { logo: string; thumbnail: string | null };
type ImageSettings = Pick<Project, "image_fit" | "image_position">;
const imageSettingFields = ["image_fit", "image_position"] as const;
const imageSettingDefaults = { image_fit: "cover", image_position: "center" };
const imageMigrationError = "Run migrate-project-image-fit.sql in Supabase before saving this image setting.";

function text(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validProjectLink(value: string) {
  if (value.length > projectLimits.url || !/^https?:\/\//i.test(value) || !URL.canParse(value)) return false;
  const url = new URL(value);
  return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
}

export async function saveProject(id: string | null, version: string, _state: FormState, form: FormData): Promise<FormState> {
  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return { error: "Sign in as a portfolio admin to save projects." };
  if (id && !isProjectId(id)) return { error: "That project could not be identified." };

  const title = text(form, "title");
  const description = text(form, "description");
  const href = text(form, "href");
  const thumb = text(form, "linkLabel") || "Visit project";
  const tagInput = text(form, "tags");
  const logo = text(form, "logo");
  const thumbnail = text(form, "thumbnail") || null;
  const imageFit = text(form, "imageFit") || undefined;
  const imagePosition = text(form, "imagePosition") || undefined;
  if (!title || title.length > projectLimits.title) return { error: "Enter a project title up to 140 characters." };
  if (!description || description.length > projectLimits.description) return { error: "Enter a project description up to 5,000 characters." };
  if (!validProjectLink(href)) return { error: "Enter a project link beginning with https:// or http://." };
  if (thumb.length > projectLimits.linkLabel || tagInput.length > projectLimits.tags) return { error: "Shorten the link label or tags." };
  if (imageFit !== undefined && !isProjectImageFit(imageFit)) return { error: "Choose a valid fit for the featured image." };
  if (imagePosition !== undefined && !isProjectImagePosition(imagePosition)) return { error: "Choose a valid position for the featured image." };

  const { client } = admin;
  let current: ProjectImages | null = null;
  if (id) {
    const result = await client.from("projects").select("logo, thumbnail").eq("id", id).eq("updated_at", version).maybeSingle<ProjectImages>();
    if (result.error) return { error: "The saved project could not be loaded. Try again." };
    if (!result.data) return { error: "This project changed while you were editing it. Reload before saving again." };
    current = result.data;
  }

  if ((logo && logo !== current?.logo && !isPortfolioMediaUrl(logo)) ||
      (thumbnail && thumbnail !== current?.thumbnail && !isPortfolioMediaUrl(thumbnail))) {
    return { error: "Choose images with the project uploader." };
  }

  const changes = {
    title, description, href, thumb, logo, thumbnail,
    tags: [...new Set(tagInput.split(",").map((tag) => tag.trim()).filter(Boolean))],
    contain: form.has("contain"),
    published: form.has("published"),
  };

  // New projects go to the end of the list; the list page sets the order after that.
  let sortOrder = 0;
  if (!id) {
    const last = await client.from("projects").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle<{ sort_order: number }>();
    if (last.error) return { error: "The project could not be saved. Check the database setup or try again." };
    sortOrder = (last.data?.sort_order ?? -1) + 1;
  }

  function writeProject(values: typeof changes & ImageSettings) {
    const query = id
      ? client.from("projects").update(values).eq("id", id).eq("updated_at", version)
      : client.from("projects").upsert({ ...values, sort_order: sortOrder, creation_id: version }, { onConflict: "creation_id", ignoreDuplicates: true });
    return query.select("id").maybeSingle<{ id: number }>();
  }
  const settings: ImageSettings = {
    ...(imageFit && { image_fit: imageFit }),
    ...(imagePosition && { image_position: imagePosition }),
  };
  let result = await writeProject({ ...changes, ...settings });
  for (let attempt = 0; attempt < imageSettingFields.length; attempt++) {
    const missing = imageSettingFields.find((field) => settings[field] && isMissingProjectImageSetting(result.error, field));
    if (!missing) break;
    if (settings[missing] !== imageSettingDefaults[missing]) return { error: imageMigrationError };
    delete settings[missing];
    result = await writeProject({ ...changes, ...settings });
  }
  let { data, error } = result;
  if (!id && !data && !error) {
    ({ data, error } = await client.from("projects").select("id").eq("creation_id", version).maybeSingle<{ id: number }>());
  }
  if (error) {
    if (error.code === "23514" && error.message.includes("projects_image_fit_check")) return { error: imageMigrationError };
    console.error("Could not save project:", error.code);
    return { error: "The project could not be saved. Check the database setup or try again." };
  }
  if (!data) return { error: "This project changed while you were editing it. Reload before saving again." };

  updateTag("content");
  revalidatePath("/");
  revalidatePath("/admin/projects");
  redirect(`/admin/projects/${data.id}?saved=1`);
}

export async function reorderProjects(ids: number[]): Promise<FormState> {
  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return { error: "Sign in as a portfolio admin to reorder projects." };
  if (!Array.isArray(ids) || !ids.every((id) => Number.isSafeInteger(id) && id > 0) || new Set(ids).size !== ids.length) {
    return { error: "The new order could not be read. Reload and try again." };
  }

  const { client } = admin;
  const { data: saved, error } = await client.from("projects").select("id, sort_order").returns<{ id: number; sort_order: number }[]>();
  if (error) return { error: "The order could not be saved. Try again." };
  if (saved.length !== ids.length || !saved.every((project) => ids.includes(project.id))) {
    return { error: "Projects changed while you were sorting them. Reload before reordering again." };
  }

  const current = new Map(saved.map((project) => [project.id, project.sort_order]));
  const results = await Promise.all(ids
    .map((id, index) => ({ id, index }))
    .filter(({ id, index }) => current.get(id) !== index)
    .map(({ id, index }) => client.from("projects").update({ sort_order: index }).eq("id", id)));
  if (results.some((result) => result.error)) return { error: "The order could not be saved. Try again." };

  updateTag("content");
  revalidatePath("/");
  revalidatePath("/admin/projects");
  return {};
}
