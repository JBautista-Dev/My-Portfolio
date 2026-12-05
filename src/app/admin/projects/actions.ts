"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getBlogAdmin } from "@/lib/admin-auth";
import { isMissingProjectImageFit, isProjectId, projectLimits } from "@/lib/admin-project";
import { isPortfolioMediaUrl } from "@/lib/portfolio-media";
import type { ProjectImageFit } from "@/lib/types";

type FormState = { error?: string };
type ProjectImages = { logo: string; thumbnail: string | null };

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
  const sortOrder = Number(text(form, "sortOrder"));
  if (!title || title.length > projectLimits.title) return { error: "Enter a project title up to 140 characters." };
  if (!description || description.length > projectLimits.description) return { error: "Enter a project description up to 5,000 characters." };
  if (!validProjectLink(href)) return { error: "Enter a project link beginning with https:// or http://." };
  if (thumb.length > projectLimits.linkLabel || tagInput.length > projectLimits.tags) return { error: "Shorten the link label or tags." };
  if (!Number.isInteger(sortOrder) || sortOrder < -2147483648 || sortOrder > 2147483647) return { error: "Enter a whole number for display order." };
  if (imageFit !== undefined && imageFit !== "cover" && imageFit !== "fill") return { error: "Choose Cover or Fill for the featured image." };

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
    title, description, href, thumb, logo, thumbnail, sort_order: sortOrder,
    tags: [...new Set(tagInput.split(",").map((tag) => tag.trim()).filter(Boolean))],
    contain: form.has("contain"),
    published: form.has("published"),
  };

  function writeProject(values: typeof changes & { image_fit?: ProjectImageFit }) {
    const query = id
      ? client.from("projects").update(values).eq("id", id).eq("updated_at", version)
      : client.from("projects").upsert({ ...values, creation_id: version }, { onConflict: "creation_id", ignoreDuplicates: true });
    return query.select("id").maybeSingle<{ id: number }>();
  }
  let result = await writeProject(imageFit ? { ...changes, image_fit: imageFit } : changes);
  if (imageFit && isMissingProjectImageFit(result.error)) {
    if (imageFit === "fill") return { error: "Run the project image fit migration in Supabase before saving with Fill." };
    result = await writeProject(changes);
  }
  let { data, error } = result;
  if (!id && !data && !error) {
    ({ data, error } = await client.from("projects").select("id").eq("creation_id", version).maybeSingle<{ id: number }>());
  }
  if (error) {
    console.error("Could not save project:", error.code);
    return { error: "The project could not be saved. Check the database setup or try again." };
  }
  if (!data) return { error: "This project changed while you were editing it. Reload before saving again." };

  updateTag("content");
  revalidatePath("/");
  revalidatePath("/admin/projects");
  redirect(`/admin/projects/${data.id}?saved=1`);
}
