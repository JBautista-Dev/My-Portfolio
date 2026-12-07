import Link from "next/link";
import { ChevronRightIcon, PlusIcon } from "@heroicons/react/24/outline";
import { requireBlogAdmin } from "@/lib/admin-auth";
import { blogVisibilityKeys, formatPostDateTime, postStatusLabels, type BlogPost } from "@/lib/blog-post";
import BlogVisibilitySwitch from "./BlogVisibilitySwitch";
import { buttonClass, postStatusPillClass, primaryClass } from "./controls";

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-dim">/admin</p>
          <h1 className="text-[22px] font-semibold tracking-[-0.01em]">Posts</h1>
        </div>
        <Link href="/blog" className={buttonClass}>View blog ↗</Link>
      </div>

      <section aria-labelledby="posts-title" className="mt-6 overflow-hidden rounded-[6px] border border-border bg-panel-a">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-2.5">
          <h2 id="posts-title" className="text-sm font-semibold">All posts{posts && <span className="ml-2 font-mono text-xs font-normal text-dim">{posts.length}</span>}</h2>
          <Link href="/admin/posts/new" prefetch={false} className={primaryClass}><PlusIcon aria-hidden="true" className="size-4" /> Create post</Link>
        </div>
        {error && <p role="alert" className="px-4 py-6 text-muted">Posts could not be loaded. Refresh the page to try again.</p>}
        {posts?.length === 0 && <p className="px-4 py-6 text-muted">You haven’t written any posts yet. Use Create post to start the blog.</p>}
        {Boolean(posts?.length) && (
          <ul className="divide-y divide-border">
            {posts?.map((post) => (
              <li key={post.id}>
                <Link href={`/admin/posts/${post.id}`} prefetch={false} className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-2 transition-colors hover:bg-surface-soft focus-visible:outline-offset-[-4px] sm:min-h-9 sm:grid-cols-[minmax(0,1fr)_minmax(0,18rem)_auto] sm:py-1.5">
                  <span className="min-w-0 text-text [overflow-wrap:anywhere]">{post.title}</span>
                  <span className="col-start-1 row-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 sm:col-start-2 sm:row-start-1">
                    <span className={`inline-flex h-5 items-center rounded-[4px] border px-1.5 font-mono text-[11.5px] ${postStatusPillClass[post.status]}`}>{postStatusLabels[post.status]}</span>
                    <time className="font-mono text-xs text-dim" dateTime={post.scheduled_at ?? post.published_at ?? post.updated_at}>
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

      <div className="mt-6 divide-y divide-border rounded-[6px] border border-border bg-panel-a">
        <BlogVisibilitySwitch setting="menu" label="Show the Blog link in the header menu" description="Show the Blog link on the public site."
          visible={settings.get(blogVisibilityKeys.menu) ?? null} unavailable={Boolean(visibility.error)} />
        <BlogVisibilitySwitch setting="redirect" label="Redirect /blog to home when the blog is hidden" description="Send visitors home from blog URLs while Blog is hidden from the menu."
          visible={settings.get(blogVisibilityKeys.redirect) ?? null} unavailable={Boolean(visibility.error)} />
      </div>
    </>
  );
}
