import Link from "next/link";
import { ChevronRightIcon, PlusIcon } from "@heroicons/react/24/outline";
import { requireBlogAdmin } from "@/lib/admin-auth";
import { blogVisibilityKeys, formatPostDateTime, postStatusLabels, type BlogPost } from "@/lib/blog-post";
import BlogVisibilitySwitch from "./BlogVisibilitySwitch";
import { buttonClass, primaryClass } from "./controls";

type AdminPost = Pick<BlogPost, "id" | "title" | "status" | "scheduled_at" | "published_at" | "updated_at">;

export default async function AdminPage() {
  const client = await requireBlogAdmin();
  const [{ data: posts, error }, visibility] = await Promise.all([
    client.from("blog_posts").select("id, title, status, scheduled_at, published_at, updated_at")
      .order("updated_at", { ascending: false }).returns<AdminPost[]>(),
    client.from("site_content").select("key, value").in("key", Object.values(blogVisibilityKeys)),
  ]);
  const settings = new Map(visibility.data?.map(({ key, value }) => [key, value === "true"]));

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Portfolio admin</h1>
        <Link href="/blog" className={buttonClass}>View blog</Link>
      </div>

      <section aria-labelledby="posts-title" className="mt-6 overflow-hidden rounded-2xl border border-border-soft bg-panel-a sm:mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-7 sm:py-4">
          <h2 id="posts-title" className="text-xl font-semibold">Posts{posts && <span className="ml-2 font-mono text-sm font-normal text-muted">{posts.length}</span>}</h2>
          <Link href="/admin/posts/new" prefetch={false} className={primaryClass}><PlusIcon aria-hidden="true" className="size-4" /> New post</Link>
        </div>
        {error && <p role="alert" className="px-5 py-7 text-muted sm:px-7">Posts could not be loaded. Refresh the page to try again.</p>}
        {posts?.length === 0 && <p className="px-5 py-7 text-muted sm:px-7">Create your first post to start the blog.</p>}
        {Boolean(posts?.length) && (
          <ul className="divide-y divide-border">
            {posts?.map((post) => (
              <li key={post.id}>
                <Link href={`/admin/posts/${post.id}`} prefetch={false} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors hover:bg-surface-soft focus-visible:outline-offset-[-4px] sm:grid-cols-[minmax(0,1fr)_minmax(0,23rem)_auto] sm:px-7 sm:py-4">
                  <span className="min-w-0 font-semibold text-text [overflow-wrap:anywhere]">{post.title}</span>
                  <span className="col-start-1 row-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 sm:col-start-2 sm:row-start-1">
                    <span className={`rounded-full border border-border-soft px-2 py-0.5 text-xs font-medium ${post.status === "draft" ? "text-muted" : "bg-surface-soft text-accent-text"}`}>{postStatusLabels[post.status]}</span>
                    <time className="text-xs text-muted sm:text-sm" dateTime={post.scheduled_at ?? post.published_at ?? post.updated_at}>
                      {formatPostDateTime(post.scheduled_at ?? post.published_at ?? post.updated_at)} PHT
                    </time>
                  </span>
                  <ChevronRightIcon aria-hidden="true" className="col-start-2 row-span-2 row-start-1 size-4 text-muted sm:col-start-3 sm:row-span-1" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6 divide-y divide-border rounded-2xl border border-border-soft bg-panel-a sm:mt-8">
        <BlogVisibilitySwitch setting="menu" label="Show Blog in menu" description="Show the Blog link on the public site."
          visible={settings.get(blogVisibilityKeys.menu) ?? null} unavailable={Boolean(visibility.error)} />
        <BlogVisibilitySwitch setting="redirect" label="Redirect hidden blog to home" description="Send visitors home from blog URLs while Blog is hidden from the menu."
          visible={settings.get(blogVisibilityKeys.redirect) ?? null} unavailable={Boolean(visibility.error)} />
      </div>
    </>
  );
}
