import { ArrowUpRightIcon, ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { blogVisibilityKeys } from "@/lib/blog-post";
import { listHomepagePosts } from "@/lib/blog-public";
import { getSiteData } from "@/lib/content";
import BlogCarousel from "./BlogCarousel";

export default async function Contact() {
  const { content } = await getSiteData();
  const blogRedirectsHome = content[blogVisibilityKeys.menu] === "false" && content[blogVisibilityKeys.redirect] === "true";
  const posts = blogRedirectsHome ? [] : await listHomepagePosts();

  return (
    <>
      <section id="contact" aria-labelledby="contact-title" className="px-4 pb-12 pt-20 sm:px-6 sm:pb-16 sm:pt-24">
        <div className="mx-auto grid max-w-[1240px] gap-6 rounded-2xl border border-border-soft bg-[var(--surface)] p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-12 lg:p-14">
          <div>
            <h2 id="contact-title" className="font-grotesk text-[clamp(2.2rem,5vw,4rem)] font-bold leading-tight tracking-[-0.02em]">
              {content["contact.heading_prefix"]} <span className="text-accent-text">{content["contact.heading_accent"]}</span>
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted sm:text-lg">{content["contact.intro"]}</p>
          </div>
          <div>
            <button type="button" popoverTarget="contact-chat" popoverTargetAction="show"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-bold text-accent-ink transition-colors hover:brightness-110 lg:min-h-12 lg:px-6">
              <ChatBubbleLeftEllipsisIcon aria-hidden="true" className="size-5" />
              Let’s talk
            </button>
          </div>
        </div>
      </section>
      {!blogRedirectsHome && (
        <section aria-labelledby="home-blog-title" className="px-4 pb-16 sm:px-6 sm:pb-24">
          <div className="mx-auto max-w-[1240px] border-t border-border-soft pt-7 sm:pt-9">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div>
                <h2 id="home-blog-title" className="font-grotesk text-3xl font-bold tracking-tight sm:text-4xl">
                  {content["blog.heading"]}<span className="text-accent-text">.</span>
                </h2>
                <p className="mt-2 max-w-xl leading-relaxed text-muted">{content["blog.intro"]}</p>
              </div>
              <Link href="/blog" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-strong px-4 text-sm font-semibold text-accent-text transition-colors hover:bg-surface-soft">
                Read the blog <ArrowUpRightIcon aria-hidden="true" className="size-4" />
              </Link>
            </div>
            {posts.length > 0 && <BlogCarousel posts={posts} />}
          </div>
        </section>
      )}
    </>
  );
}
