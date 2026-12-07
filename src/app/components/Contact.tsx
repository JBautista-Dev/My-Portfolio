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
      <section id="contact" aria-labelledby="contact-title" className="px-4 sm:px-8">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-end justify-between gap-8 border-t border-border py-16 md:py-22">
          <div className="min-w-0">
            <p className="font-mono text-[13px] text-dim">03 / contact</p>
            <h2 id="contact-title" className="mt-3 text-[clamp(2.75rem,7vw,5.25rem)] leading-[0.98] font-semibold tracking-[-0.04em]">
              {content["contact.heading_prefix"]} <span className="text-accent-text">{content["contact.heading_accent"]}</span>
            </h2>
            <p className="mt-4 max-w-md text-muted">{content["contact.intro"]}</p>
          </div>
          <button type="button" popoverTarget="contact-chat" popoverTargetAction="show"
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-[5px] bg-accent px-6 text-base font-semibold text-accent-ink transition-colors hover:brightness-110 sm:w-auto">
            <ChatBubbleLeftEllipsisIcon aria-hidden="true" className="size-5" />
            Let’s talk
          </button>
        </div>
      </section>
      {!blogRedirectsHome && (
        <section aria-labelledby="home-blog-title" className="px-4 sm:px-8">
          <div className="mx-auto max-w-[1200px] border-t border-border py-16 md:py-22">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="font-mono text-[13px] text-dim">04 / blog</p>
                <h2 id="home-blog-title" className="mt-3 text-[clamp(2.25rem,4.5vw,2.75rem)] leading-[1.05] font-semibold tracking-[-0.03em]">
                  {content["blog.heading"]}
                </h2>
                <p className="mt-3 max-w-xl text-muted">{content["blog.intro"]}</p>
              </div>
              <Link href="/blog" className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-accent-text underline-offset-4 hover:underline">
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
