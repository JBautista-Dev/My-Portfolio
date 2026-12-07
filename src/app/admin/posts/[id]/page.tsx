import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBlogAdmin } from "@/lib/admin-auth";
import { isPostId, postStatusLabels, type BlogPost } from "@/lib/blog-post";
import { postStatusPillClass } from "../../controls";
import PostEditor from "./PostEditor";

export const maxDuration = 120;

const savedMessages: Record<string, string> = {
  save: "Post saved.",
  publish: "Post published.",
  schedule: "Post scheduled.",
  "publication-date": "Publication date updated.",
  draft: "Post moved to draft.",
};

export default async function AdminPostPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const client = await requireBlogAdmin();
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const isNew = id === "new";
  const aiEnabled = Boolean(process.env.OPENAI_API_KEY);
  if (!isNew && !isPostId(id)) notFound();

  let post: BlogPost | null = null;
  if (!isNew) {
    const result = await client.from("blog_posts").select("id, slug, title, excerpt, body, banner_url, banner_alt, status, scheduled_at, published_at, updated_at")
      .eq("id", id).maybeSingle<BlogPost>();
    if (result.error) {
      return (
        <>
          <Link href="/admin" className="text-sm font-medium text-accent-text hover:underline">All posts</Link>
          <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.01em]">Edit post</h1>
          <p role="alert" className="mt-4 text-muted">The post could not be loaded. Refresh the page to try again.</p>
        </>
      );
    }
    if (!result.data) notFound();
    post = result.data;
  }

  return (
    <>
      <Link href="/admin" className="text-sm font-medium text-accent-text hover:underline">All posts</Link>
      <div className="mt-4 mb-7 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-[22px] font-semibold tracking-[-0.01em]">{isNew ? "New post" : "Edit post"}</h1>
        {post && <span className={`inline-flex h-6 items-center rounded-[4px] border px-2 font-mono text-xs ${postStatusPillClass[post.status]}`}>{postStatusLabels[post.status]}</span>}
      </div>
      {saved && Object.hasOwn(savedMessages, saved) && <p role="status" className="mb-5 text-sm font-medium text-accent-text">{savedMessages[saved]}</p>}
      <PostEditor key={`${id}:${post?.updated_at ?? ""}`} id={post?.id ?? crypto.randomUUID()} post={post} aiEnabled={aiEnabled} />
    </>
  );
}
