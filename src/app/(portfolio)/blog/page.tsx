import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatPostDate } from "@/lib/blog-post";
import { blogRedirectsHome, listPublishedPosts } from "@/lib/blog-public";
import { getSiteData } from "@/lib/content";

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getSiteData();
  return { title: content["seo.blog_title"], description: content["seo.blog_description"], alternates: { canonical: "/blog" } };
}

export default async function BlogPage() {
  if (await blogRedirectsHome()) redirect("/");
  const [posts, { content }] = await Promise.all([listPublishedPosts(), getSiteData()]);

  return (
    <main id="main" className="mx-auto min-h-[80vh] max-w-5xl px-6 pb-24 pt-32 sm:pt-40">
      <h1 className="text-6xl font-bold tracking-[-0.06em] sm:text-8xl">{content["blog.heading"]}<span className="text-accent-text">.</span></h1>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">{content["blog.intro"]}</p>

      <div className="mt-12 border-t border-border-soft sm:mt-16">
        {posts === null && <p className="py-8 text-muted">{content["blog.unavailable"]}</p>}
        {posts?.length === 0 && <p className="py-8 text-muted">{content["blog.empty"]}</p>}
        {posts?.map((post) => (
          <article key={post.slug} className="border-b border-border-soft">
            <Link href={`/blog/${post.slug}`} className={`group grid items-start gap-4 py-7 focus-visible:outline-offset-[-2px] sm:gap-6 sm:py-9 ${post.banner_url ? "sm:grid-cols-[12rem_minmax(0,1fr)]" : ""}`}>
              {post.banner_url && <Image unoptimized src={post.banner_url} alt="" width={384} height={216}
                className="aspect-video w-full rounded-lg border border-border-soft object-cover" />}
              <div className="[overflow-wrap:anywhere]">
                <time dateTime={post.published_at} className="font-mono text-sm text-dim">{formatPostDate(post.published_at)}</time>
                <h2 className="mt-1 text-2xl font-bold tracking-tight transition-colors group-hover:text-accent-text sm:text-3xl">{post.title}</h2>
                <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{post.excerpt}</p>
              </div>
            </Link>
          </article>
        ))}
      </div>
    </main>
  );
}
