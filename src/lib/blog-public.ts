import "server-only";
import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { cache } from "react";
import { blogVisibilityKeys, type BlogPost } from "./blog-post";
import { supabaseAnonKey, supabaseUrl } from "./supabase-config";

type PostSummary = Pick<BlogPost, "slug" | "title" | "excerpt" | "banner_url"> & { published_at: string };
type PublicPost = PostSummary & Pick<BlogPost, "body" | "banner_alt">;

// Use current visibility and publication settings, including changes made by Cron.
const blog = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    })
  : null;

export const blogRedirectsHome = cache(async () => {
  // A redirect exits before posts load, so opt out of prerendering here as well.
  await connection();
  const result = await blog?.from("site_content").select("key, value").in("key", Object.values(blogVisibilityKeys));
  if (result?.error) console.error("Could not read blog visibility:", result.error.code);
  if (!result?.data) return false;

  const visibility = new Map(result.data.map(({ key, value }) => [key, value]));
  return visibility.get(blogVisibilityKeys.menu) === "false" && visibility.get(blogVisibilityKeys.redirect) === "true";
});

export async function listPublishedPosts() {
  await connection();
  const result = await blog?.from("blog_posts").select("slug, title, excerpt, banner_url, published_at")
    .eq("status", "published").order("published_at", { ascending: false }).order("slug")
    .returns<PostSummary[]>();

  if (result?.error) console.error("Could not list published posts:", result.error.code);
  return result?.data ?? null;
}

export const getPublishedPost = cache(async (slug: string) => {
  await connection();
  const result = await blog?.from("blog_posts").select("slug, title, excerpt, body, banner_url, banner_alt, published_at")
    .eq("status", "published").eq("slug", slug).maybeSingle<PublicPost>();

  if (result?.error) console.error("Could not load published post:", result.error.code);
  return { post: result?.data ?? null, unavailable: !result || Boolean(result.error) };
});
