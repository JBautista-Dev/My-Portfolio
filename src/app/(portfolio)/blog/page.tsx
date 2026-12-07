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
    <main id="main" className="mx-auto min-h-[80vh] max-w-[1264px] px-4 pb-24 sm:px-8">
      <div className="border-b border-border pt-14 pb-10 sm:pt-22 sm:pb-12">
        <p className="font-mono text-[13px] text-dim">~/blog</p>
        <h1 className="mt-3 text-[clamp(3.5rem,8vw,6.5rem)] leading-[0.92] font-semibold tracking-[-0.04em]">{content["blog.heading"]}</h1>
        <p className="mt-4 max-w-[32em] text-[17px] text-muted sm:text-[19px]">{content["blog.intro"]}</p>
      </div>

      {posts && posts.length > 0 && (
        <p className="flex justify-between border-b border-border py-3.5 font-mono text-[13px] text-dim">
          <span>{String(posts.length).padStart(2, "0")} posts</span><span>newest first</span>
        </p>
      )}
      {posts === null && <p className="py-8 text-muted">{content["blog.unavailable"]}</p>}
      {posts?.length === 0 && <p className="py-8 text-muted">{content["blog.empty"]}</p>}
      {posts?.map((post) => (
        <article key={post.slug} className="border-b border-border">
          <Link href={`/blog/${post.slug}`} className="group flex flex-wrap items-start gap-x-10 gap-y-3 py-7 focus-visible:outline-offset-[-2px] sm:py-8">
            <time dateTime={post.published_at} className="shrink-0 basis-32 pt-1.5 font-mono text-[13px] text-dim">{formatPostDate(post.published_at)}</time>
            <div className="min-w-0 flex-[1_1_420px] [overflow-wrap:anywhere]">
              <h2 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.015em] transition-colors group-hover:text-accent-text">{post.title}</h2>
              <p className="mt-2 max-w-[40em] text-muted">{post.excerpt}</p>
            </div>
            {post.banner_url && <Image unoptimized src={post.banner_url} alt="" width={384} height={216}
              className="aspect-video w-full rounded-[4px] border border-border object-cover sm:w-50 sm:shrink-0" />}
          </Link>
        </article>
      ))}
    </main>
  );
}
