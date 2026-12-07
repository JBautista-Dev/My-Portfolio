import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ARTICLE_BODY_ID, ArticleToc, ReadingProgressBar } from "@/app/components/ArticleProgress";
import BlogMarkdown from "@/app/components/BlogMarkdown";
import { getToc, readingMinutes } from "@/lib/blog-headings";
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

  const toc = post ? getToc(post.body) : [];
  const allPosts = (
    <Link href="/blog" className="inline-flex min-h-11 items-center font-mono text-[13px] text-dim transition-colors hover:text-text">
      ← {content["blog.all_posts"]}
    </Link>
  );

  return (
    <main id="main" className="mx-auto min-h-[80vh] max-w-[1264px] px-4 pt-6 pb-16 sm:px-8 sm:pt-8 sm:pb-24">
      {allPosts}
      {post ? (
        <article className="[overflow-wrap:anywhere]">
          <ReadingProgressBar />
          <header className="max-w-[760px] pt-8 pb-10 sm:pt-10">
            <p className="font-mono text-[13px] text-dim">
              <time dateTime={post.published_at}>{formatPostDate(post.published_at)}</time>
              {" · "}{readingMinutes(post.body)} min read
            </p>
            <h1 className="mt-4 text-[clamp(2.5rem,5.5vw,4rem)] leading-[1.02] font-semibold tracking-[-0.035em]">{post.title}</h1>
            <p className="mt-5 text-[19px] leading-normal text-muted sm:text-[21px]">{post.excerpt}</p>
          </header>
          {post.banner_url && (
            <figure className="m-0 mb-12 sm:mb-16">
              <Image unoptimized src={post.banner_url} alt={post.banner_alt} width={1536} height={864}
                loading="eager" className="aspect-[21/9] w-full rounded-[6px] border border-border object-cover max-sm:aspect-video" />
            </figure>
          )}
          <div className={toc.length >= 3 ? "grid items-start gap-16 lg:grid-cols-[minmax(0,680px)_240px] lg:justify-between" : ""}>
            <div className="max-w-[680px] min-w-0">
              {/* Small screens: the contents sit above the article, collapsed. */}
              {toc.length >= 3 && <ArticleToc toc={toc} collapsible />}
              <div id={ARTICLE_BODY_ID}><BlogMarkdown body={post.body} /></div>
              <div className="mt-14 flex flex-wrap justify-between gap-3 border-t border-border pt-6">
                {allPosts}
              </div>
            </div>
            {/* Wide screens: a sticky sidebar beside the article. */}
            {toc.length >= 3 && <ArticleToc toc={toc} />}
          </div>
        </article>
      ) : <h1 className="mt-8 text-3xl font-semibold tracking-tight">{content["blog.post_unavailable"]}</h1>}
    </main>
  );
}

