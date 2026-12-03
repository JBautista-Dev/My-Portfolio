import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MarkdownManager } from "@tiptap/markdown";
import { postStatusLabels, type BlogPost } from "./blog-post";
import { contentDefaults } from "./content-defaults";
import { portfolioMediaBucket, type MediaDeletionReview, type MediaUsage } from "./portfolio-media";
import { siteContentSections } from "./site-editor";

const markdown = new MarkdownManager({ extensions: [] }).instance;
const contentFields = new Map(contentDefaults.map((field) => [field[0], field]));
const pageSize = 100;

type PostReference = Pick<BlogPost, "id" | "title" | "status" | "body" | "banner_url">;
type ProjectReference = { id: number; title: string; published: boolean; logo: string; thumbnail: string | null; href: string };
type SiteReference = { key: string; value: string; label: string };
type LinkReference = { id: number; label: string; href: string };

async function readReferences<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await read(offset, offset + pageSize - 1);
    if (error || !data) throw error ?? new Error("Missing media reference data");
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

function referencesImage(value: string | null, image: URL) {
  if (!value) return false;
  const url = value.startsWith("//") ? `${image.protocol}${value}` : value;
  if (!URL.canParse(url)) return false;
  const reference = new URL(url);
  return reference.origin === image.origin && reference.pathname === image.pathname;
}

function articleUsesImage(body: string, image: URL) {
  let found = false;
  markdown.walkTokens(markdown.lexer(body, { gfm: false }), (token) => {
    if (!found && (token.type === "image" || token.type === "link") && typeof token.href === "string") {
      found = referencesImage(token.href, image);
    }
  });
  return found;
}

function siteContentUsage({ key, label }: SiteReference): MediaUsage {
  const field = contentFields.get(key);
  const section = field?.[2];
  let title = "Site content";
  let href = "/admin/content";
  if (section === "work" || section === "preview") {
    title = "Homepage case study";
    href = `/admin/projects/case-study${section === "preview" ? "#case-study-media" : ""}`;
  } else if (section && Object.hasOwn(siteContentSections, section)) {
    title = section === "header" || section === "footer" || section === "seo"
      ? "All public pages" : siteContentSections[section as keyof typeof siteContentSections];
    href = `/admin/content?section=${section}`;
  }
  return { id: `content:${key}`, title, detail: field?.[3] || label || key, href };
}

export async function reviewMediaDeletion(client: SupabaseClient, name: string): Promise<MediaDeletionReview> {
  const { publicUrl } = client.storage.from(portfolioMediaBucket).getPublicUrl(name).data;
  const image = new URL(publicUrl);
  // File names have already been validated as a UUID or SHA-256 name with an image extension.
  const pattern = `*${name}*`;
  const [posts, projects, content, navigation, social] = await Promise.all([
    readReferences<PostReference>((from, to) => client.from("blog_posts").select("id, title, status, body, banner_url")
      .or(`banner_url.like.${pattern},body.like.${pattern}`).order("id").range(from, to)),
    readReferences<ProjectReference>((from, to) => client.from("projects").select("id, title, published, logo, thumbnail, href")
      .or(`logo.like.${pattern},thumbnail.like.${pattern},href.like.${pattern}`).order("id").range(from, to)),
    readReferences<SiteReference>((from, to) => client.from("site_content").select("key, value, label")
      .like("value", pattern).order("key").range(from, to)),
    readReferences<LinkReference>((from, to) => client.from("nav_links").select("id, label, href")
      .like("href", pattern).order("id").range(from, to)),
    readReferences<LinkReference>((from, to) => client.from("social_links").select("id, label, href")
      .like("href", pattern).order("id").range(from, to)),
  ]);

  const usages: MediaUsage[] = [];
  for (const post of posts) {
    const fields = [];
    if (referencesImage(post.banner_url, image)) fields.push("Banner and blog list thumbnail");
    if (articleUsesImage(post.body, image)) fields.push("Article content");
    if (fields.length) usages.push({ id: `post:${post.id}`, title: post.title, detail: `${postStatusLabels[post.status]} post · ${fields.join(", ")}`, href: `/admin/posts/${post.id}` });
  }
  for (const project of projects) {
    const fields = [];
    if (referencesImage(project.logo, image)) fields.push("Logo");
    if (referencesImage(project.thumbnail, image)) fields.push("Thumbnail");
    if (referencesImage(project.href, image)) fields.push("Project link");
    if (fields.length) usages.push({ id: `project:${project.id}`, title: project.title, detail: `${project.published ? "Homepage project" : "Hidden project"} · ${fields.join(", ")}`, href: `/admin/projects/${project.id}` });
  }
  usages.push(...content.filter(({ value }) => referencesImage(value, image)).map(siteContentUsage));
  for (const link of navigation) {
    if (referencesImage(link.href, image)) usages.push({ id: `nav:${link.id}`, title: "All public pages", detail: `Menu link · ${link.label}`, href: "/admin/content?section=header" });
  }
  for (const link of social) {
    if (referencesImage(link.href, image)) usages.push({ id: `social:${link.id}`, title: "Homepage", detail: `Social link · ${link.label}`, href: "/admin/content?section=contact" });
  }

  const confirmation = createHash("sha256").update(JSON.stringify([name, usages])).digest("hex");
  return { usages, confirmation };
}
