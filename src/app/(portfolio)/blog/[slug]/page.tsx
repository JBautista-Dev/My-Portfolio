import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import BlogMarkdown from "@/app/components/BlogMarkdown";
import { formatPostDate, isPostSlug } from "@/lib/blog-post";
import { blogRedirectsHome, getPublishedPost } from "@/lib/blog-public";
import { getSiteData } from "@/lib/content";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { content } = await getSiteData();
  if (!isPostSlug(slug) || await blogRedirectsHome()) return { title: content["seo.blog_title"] };

  const { post } = await getPublishedPost(slug);
  if (!post) return { title: content["seo.blog_title"] };

  return {
    title: content["seo.site_name"] ? `${post.title} | ${content["seo.site_name"]}` : post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { title: post.title, description: post.excerpt, type: "article", publishedTime: post.published_at },
  };
}

export default async function BlogPostPage({ params }: Props) {
  if (await blogRedirectsHome()) redirect("/");
  const { slug } = await params;
  if (!isPostSlug(slug)) notFound();
  const [{ post, unavailable }, { content }] = await Promise.all([getPublishedPost(slug), getSiteData()]);
  if (!post && !unavailable) notFound();

  return (
    <main id="main" className="mx-auto min-h-[80vh] max-w-3xl px-6 pb-24 pt-28 sm:pt-36">
      <Link href="/blog" className="text-sm font-semibold text-accent-text hover:underline">{content["blog.all_posts"]}</Link>
      {post ? (
        <article className="mt-7 [overflow-wrap:anywhere]">
          <header className="border-b border-border-soft pb-8 sm:pb-10">
            <time dateTime={post.published_at} className="font-mono text-sm text-dim">{formatPostDate(post.published_at)}</time>
            <h1 className="mt-4 text-4xl font-bold tracking-[-0.045em] sm:text-6xl">{post.title}</h1>
            <p className="mt-5 text-lg leading-relaxed text-muted sm:text-xl">{post.excerpt}</p>
          </header>
          {post.banner_url && <Image unoptimized src={post.banner_url} alt={post.banner_alt} width={1536} height={864}
            loading="eager" className="mt-8 aspect-video w-full rounded-2xl border border-border-soft object-cover sm:mt-10" />}
          <div className="mt-8 sm:mt-10"><BlogMarkdown body={post.body} /></div>
        </article>
      ) : <h1 className="mt-7 text-3xl font-bold tracking-tight">{content["blog.post_unavailable"]}</h1>}
    </main>
  );
}
