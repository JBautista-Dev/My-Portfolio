import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import BlogMarkdown from "@/app/components/BlogMarkdown";
import { formatPostDate, isPostSlug } from "@/lib/blog-post";
import { blogRedirectsHome, getPublishedPost } from "@/lib/blog-public";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isPostSlug(slug) || await blogRedirectsHome()) return { title: "Blog | Joshua Bautista" };

  const { post } = await getPublishedPost(slug);
  if (!post) return { title: "Blog | Joshua Bautista" };

  return {
    title: `${post.title} | Joshua Bautista`,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { title: post.title, description: post.excerpt, type: "article", publishedTime: post.published_at },
  };
}

export default async function BlogPostPage({ params }: Props) {
  if (await blogRedirectsHome()) redirect("/");
  const { slug } = await params;
  if (!isPostSlug(slug)) notFound();
  const { post, unavailable } = await getPublishedPost(slug);
  if (!post && !unavailable) notFound();

  return (
    <main className="mx-auto min-h-[80vh] max-w-3xl px-6 pb-24 pt-28 sm:pt-36">
      <Link href="/blog" className="text-sm font-semibold text-accent-text hover:underline">All posts</Link>
      {post ? (
        <article className="mt-7 [overflow-wrap:anywhere]">
          <header className="border-b border-border-soft pb-8 sm:pb-10">
            <time dateTime={post.published_at} className="font-mono text-sm text-dim">{formatPostDate(post.published_at)}</time>
            <h1 className="mt-4 text-4xl font-bold tracking-[-0.045em] sm:text-6xl">{post.title}</h1>
            <p className="mt-5 text-lg leading-relaxed text-muted sm:text-xl">{post.excerpt}</p>
          </header>
          <div className="mt-8 sm:mt-10"><BlogMarkdown body={post.body} /></div>
        </article>
      ) : <h1 className="mt-7 text-3xl font-bold tracking-tight">Post temporarily unavailable</h1>}
    </main>
  );
}
