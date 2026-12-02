import Link from "next/link";
import { PlusIcon } from "@heroicons/react/24/outline";
import { requireBlogAdmin } from "@/lib/admin-auth";
import { blogVisibilityKeys, formatPostDateTime, postStatusLabels, type BlogPost } from "@/lib/blog-post";
import { signOut } from "./actions";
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
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Portfolio admin</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/projects" className={buttonClass}>Manage projects</Link>
          <Link href="/blog" className={buttonClass}>View blog</Link>
          <form action={signOut}><button className={buttonClass}>Sign out</button></form>
        </div>
      </div>

      <div className="mt-8 divide-y divide-border rounded-2xl border border-border-soft bg-panel-a">
        <BlogVisibilitySwitch setting="menu" label="Show Blog in menu" description="Show the Blog link on the public site."
          visible={settings.get(blogVisibilityKeys.menu) ?? null} unavailable={Boolean(visibility.error)} />
        <BlogVisibilitySwitch setting="redirect" label="Redirect hidden blog to home" description="Send visitors home from blog URLs while Blog is hidden from the menu."
          visible={settings.get(blogVisibilityKeys.redirect) ?? null} unavailable={Boolean(visibility.error)} />
      </div>

      <section aria-labelledby="posts-title" className="mt-10 overflow-hidden rounded-2xl border border-border-soft bg-panel-a">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-7">
          <h2 id="posts-title" className="text-xl font-semibold">Posts{posts && <span className="ml-2 font-mono text-sm font-normal text-muted">{posts.length}</span>}</h2>
          <Link href="/admin/posts/new" className={primaryClass}><PlusIcon aria-hidden="true" className="size-4" /> New post</Link>
        </div>
        {error && <p role="alert" className="px-5 py-7 text-muted sm:px-7">Posts could not be loaded. Refresh the page to try again.</p>}
        {posts?.length === 0 && <p className="px-5 py-7 text-muted sm:px-7">Create your first post to start the blog.</p>}
        {Boolean(posts?.length) && (
          <ul className="divide-y divide-border">
            {posts?.map((post) => (
              <li key={post.id}>
                <Link href={`/admin/posts/${post.id}`} className="grid gap-x-6 gap-y-1.5 px-5 py-4 transition-colors hover:bg-surface-soft focus-visible:outline-offset-[-4px] sm:grid-cols-[minmax(0,1fr)_7rem_15rem] sm:items-center sm:px-7">
                  <span className="min-w-0 break-words font-semibold text-text">{post.title}</span>
                  <span className={`text-sm ${post.status === "published" ? "text-accent-text" : "text-muted"}`}>{postStatusLabels[post.status]}</span>
                  <time className="text-sm text-muted" dateTime={post.scheduled_at ?? post.published_at ?? post.updated_at}>
                    {formatPostDateTime(post.scheduled_at ?? post.published_at ?? post.updated_at)} PHT
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
