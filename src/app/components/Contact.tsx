import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import ContactClient from "./ContactClient";
import { blogVisibilityKeys } from "@/lib/blog-post";
import { getSiteData } from "@/lib/content";

export default async function Contact() {
  const { content, socialLinks } = await getSiteData();
  const blogRedirectsHome = content[blogVisibilityKeys.menu] === "false" && content[blogVisibilityKeys.redirect] === "true";

  return (
    <>
      <ContactClient content={content} socialLinks={socialLinks} />
      {!blogRedirectsHome && (
        <section aria-labelledby="home-blog-title" className="px-4 pb-16 sm:px-6 sm:pb-24">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-5 border-t border-border-soft pt-7 sm:pt-9">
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
        </section>
      )}
    </>
  );
}
