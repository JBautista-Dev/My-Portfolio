import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatPostDate } from "@/lib/blog-post";
import { blogRedirectsHome, listPublishedPosts } from "@/lib/blog-public";

export const metadata: Metadata = {
  title: "Blog | Joshua Bautista",
  description: "Notes on CMS development and front-end work by Joshua Bautista.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  if (await blogRedirectsHome()) redirect("/");
  const posts = await listPublishedPosts();

  return (
    <main className="mx-auto min-h-[80vh] max-w-5xl px-6 pb-24 pt-32 sm:pt-40">
      <h1 className="text-6xl font-bold tracking-[-0.06em] sm:text-8xl">Blog<span className="text-accent-text">.</span></h1>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">Notes on CMS development, front-end work, and lessons from my projects.</p>

      <div className="mt-12 border-t border-border-soft sm:mt-16">
        {posts === null && <p className="py-8 text-muted">Posts are temporarily unavailable. Please check back soon.</p>}
        {posts?.length === 0 && <p className="py-8 text-muted">No posts have been published yet.</p>}
        {posts?.map((post) => (
          <article key={post.slug} className="border-b border-border-soft">
            <Link href={`/blog/${post.slug}`} className="group grid gap-2 py-7 transition-colors focus-visible:outline-offset-[-2px] sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6 sm:py-9">
              <time dateTime={post.published_at} className="font-mono text-sm text-dim sm:pt-1.5">{formatPostDate(post.published_at)}</time>
              <div className="[overflow-wrap:anywhere]">
                <h2 className="text-2xl font-bold tracking-tight transition-colors group-hover:text-accent-text sm:text-3xl">{post.title}</h2>
                <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{post.excerpt}</p>
              </div>
            </Link>
          </article>
        ))}
      </div>
    </main>
  );
}
