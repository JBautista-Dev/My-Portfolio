"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createBlogSession, endAdminSession, getBlogAdmin, googleAdminEnabled, renewAdminIdleSession, verifyAdminSignIn } from "@/lib/admin-auth";
import { requestBlogDraft } from "@/lib/blog-openai";
import { blogImageAltLimit, blogVisibilityKeys, draftInputLimits, isPostId, isPostSlug, postLimits, readScheduleInput, toPostSlug, type BlogPost, type BlogVisibilitySetting } from "@/lib/blog-post";
import { parseResearchSites } from "@/lib/blog-research";
import { isPortfolioMediaUrl } from "@/lib/portfolio-media";

type FormState = { error?: string };
type BlogVisibilityState = FormState & { visible: boolean };
type Publication = Pick<BlogPost, "status" | "published_at" | "scheduled_at" | "banner_url">;

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

export async function signIn(_state: FormState, form: FormData): Promise<FormState> {
  const login = field(form, "login").trim();
  const password = field(form, "password");
  if (!login || login.length > 254 || !password || password.length > 1024) {
    return { error: "Enter your username or email and password." };
  }

  const username = process.env.ADMIN_LOGIN_USERNAME?.trim();
  const email = login.includes("@") ? login
    : username?.toLowerCase() === login.toLowerCase() ? process.env.ADMIN_LOGIN_EMAIL?.trim() : undefined;
  if (!email) return { error: "Sign-in failed. Check your credentials and try again." };

  const client = await createBlogSession();
  if (!client) return { error: "Supabase is required to sign in." };

  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Sign-in failed. Check your credentials and try again." };

  const access = await verifyAdminSignIn(client);
  if (access === "unavailable") return { error: "Admin access could not be checked. Verify the Supabase setup." };
  if (access === "denied") return { error: "This account does not have blog admin access." };

  redirect(access === "admin" ? "/admin" : "/admin/login");
}

export async function activateAdmin(_state: FormState, form: FormData): Promise<FormState> {
  const admin = await getBlogAdmin();
  if (admin.state === "admin") {
    await renewAdminIdleSession();
    redirect("/admin");
  }
  if (admin.state !== "setup-required") return { error: "Sign in with your admin account to enter a setup code." };

  const code = field(form, "setupCode").trim();
  if (!/^[0-9a-f]{32}$/i.test(code)) return { error: "Enter your 32-character setup code." };

  const { data, error } = await admin.client.rpc("activate_portfolio_admin", { setup_code: code });
  if (error) return { error: "The setup code could not be checked. Try again." };
  if (data !== true) return { error: "That setup code was not accepted." };

  await renewAdminIdleSession();
  redirect("/admin");
}

export async function signInWithGoogle() {
  if (!googleAdminEnabled) redirect("/admin/login");

  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  if (!origin || !/^https?:\/\//i.test(origin) || !URL.canParse(origin) || new URL(origin).host !== host) {
    redirect("/admin/login?google=failed");
  }

  const client = await createBlogSession();
  if (!client) redirect("/admin/login?google=failed");

  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: new URL("/admin/auth/callback", origin).href,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) redirect("/admin/login?google=failed");

  redirect(data.url);
}

export async function signOut() {
  await endAdminSession(await createBlogSession());
  redirect("/admin/login");
}

export async function setBlogVisibility(setting: BlogVisibilitySetting, state: BlogVisibilityState, form: FormData): Promise<BlogVisibilityState> {
  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return { visible: state.visible, error: "Sign in as a portfolio admin to change blog visibility." };

  const value = field(form, "visible");
  if (!Object.hasOwn(blogVisibilityKeys, setting) || (value !== "true" && value !== "false")) {
    return { visible: state.visible, error: "Choose a valid blog visibility setting." };
  }

  const { data, error } = await admin.client.from("site_content").update({ value })
    .eq("key", blogVisibilityKeys[setting]).select("value").maybeSingle<{ value: string }>();
  if (error || !data) return { visible: state.visible, error: "The blog setting could not be saved. Check the Supabase setup and try again." };

  updateTag("content");
  revalidatePath("/", "layout");
  return { visible: data.value === "true" };
}

export async function generateDraft(topic: string, notes: string, sources: string) {
  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return { error: "Sign in as a blog admin to generate a draft." };

  if (typeof topic !== "string" || typeof notes !== "string" || typeof sources !== "string") return { error: "Enter a topic and use text for any notes or website links." };
  const trimmedTopic = topic.trim();
  if (!trimmedTopic) return { error: "Enter a topic for the draft." };
  if (topic.length > draftInputLimits.topic || notes.length > draftInputLimits.notes) return { error: "Shorten the topic or notes and try again." };
  if (sources.length > draftInputLimits.sources * (draftInputLimits.sourceUrl + 2)) return { error: "Shorten the website links and try again." };
  const research = parseResearchSites(sources);
  if (!research.sites) return { error: research.error };

  return requestBlogDraft(trimmedTopic, notes.trim(), research.sites);
}

export async function savePost(id: string, version: string | null, _state: FormState, form: FormData): Promise<FormState> {
  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return { error: "Sign in as a blog admin to save posts." };
  if (!isPostId(id)) return { error: "That post could not be identified." };

  const intent = field(form, "intent") || "save";
  if (!["save", "publish", "schedule", "draft"].includes(intent)) return { error: "Choose a valid publishing action." };

  const title = field(form, "title").trim();
  const excerpt = field(form, "excerpt").trim();
  const body = field(form, "body").trim();
  const bannerUrl = field(form, "bannerUrl").trim() || null;
  const bannerAlt = bannerUrl ? field(form, "bannerAlt").trim() : "";
  const slug = field(form, "slug").trim() || toPostSlug(title) || `post-${id.slice(0, 8)}`;

  if (!title || title.length > postLimits.title) return { error: `Enter a title up to ${postLimits.title} characters.` };
  if (!isPostSlug(slug)) return { error: "Use lowercase letters, numbers, and single hyphens for the URL slug." };
  if (excerpt.length > postLimits.excerpt || body.length > postLimits.body) return { error: "Shorten the excerpt or article to fit the editor limits." };
  if (bannerUrl && !isPortfolioMediaUrl(bannerUrl)) return { error: "Upload a banner or choose one from the media library." };
  if (bannerAlt.length > blogImageAltLimit) return { error: "Shorten the banner description to 200 characters." };

  const { client } = admin;
  let current: Publication | null = null;
  if (version) {
    const result = await client.from("blog_posts").select("status, published_at, scheduled_at, banner_url")
      .eq("id", id).eq("updated_at", version).maybeSingle<Publication>();
    if (result.error) return { error: "The saved post could not be loaded. Try again." };
    if (!result.data) return { error: "This post changed while you were editing it. Reload it before saving again." };
    current = result.data;
  }

  let status = current?.status ?? "draft";
  let scheduledAt = current?.scheduled_at ?? null;
  let publishedAt = current?.published_at ?? null;

  if (intent === "schedule") {
    const date = readScheduleInput(field(form, "schedule"));
    if (!date) return { error: "Choose a valid publication date and time in Philippine time." };
    const isFuture = date.getTime() > Date.now();
    if (isFuture && status === "published") return { error: "Move this post to draft before scheduling a future publication." };
    status = isFuture ? "scheduled" : "published";
    scheduledAt = isFuture ? date.toISOString() : null;
    publishedAt = isFuture ? null : date.toISOString();
  }
  if (intent === "publish") {
    status = "published";
    publishedAt ??= new Date().toISOString();
    scheduledAt = null;
  }
  if (intent === "draft") {
    status = "draft";
    publishedAt = null;
    scheduledAt = null;
  }
  if (status !== "draft" && (!excerpt || !body)) return { error: "Add a teaser and article before publishing or scheduling." };
  // Older published and scheduled posts can still be edited without a banner.
  if (!bannerUrl && (intent === "publish" || (intent === "schedule" && current?.status !== "published") || (status !== "draft" && current?.banner_url))) {
    return { error: "Add a post banner before publishing or scheduling." };
  }

  const changes = { title, slug, excerpt, body, banner_url: bannerUrl, banner_alt: bannerAlt, status, scheduled_at: scheduledAt, published_at: publishedAt };
  const query = version
    ? client.from("blog_posts").update(changes).eq("id", id).eq("updated_at", version)
    : client.from("blog_posts").insert({ id, ...changes });
  const { data, error } = await query.select("id").maybeSingle();

  if (error?.code === "23505") return { error: "That URL slug is already in use, or this post has already been saved. Check the post list and choose a unique slug." };
  if (error) {
    console.error("Could not save blog post:", error.code);
    return { error: "The post could not be saved. Try again." };
  }
  if (!data) return { error: "This post changed while you were editing it. Reload it before saving again." };

  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/blog/[slug]", "page");
  const saved = intent === "schedule" && status === "published"
    ? current?.status === "published" ? "publication-date" : "publish"
    : intent;
  redirect(`/admin/posts/${data.id}?saved=${saved}`);
}
