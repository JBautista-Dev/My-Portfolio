"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/24/outline";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { formatPostDate } from "@/lib/blog-post";
import type { PostSummary } from "@/lib/blog-public";

const controlClass = "inline-flex size-11 items-center justify-center rounded-[5px] border border-border-strong text-text hover:border-text disabled:opacity-40 disabled:hover:border-border-strong";

export default function BlogCarousel({ posts }: { posts: PostSummary[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  function goToSlide(index: number) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: track.clientWidth * index });
  }

  return (
    <div className="mt-8">
      <ul id="home-blog-slides" aria-label="Latest blog posts" ref={trackRef}
        onScroll={({ currentTarget: track }) => {
          if (track.clientWidth) setActiveIndex(Math.min(posts.length - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth))));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] motion-safe:scroll-smooth">
        {posts.map((post) => (
          <li key={post.slug} className="w-full min-w-0 shrink-0 snap-start">
            <Link href={`/blog/${post.slug}`}
              className={`group grid h-full min-h-56 overflow-hidden rounded-[6px] border border-border bg-panel-a transition-colors hover:border-border-strong focus-visible:outline-offset-[-3px] ${post.banner_url ? "md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]" : ""}`}>
              {post.banner_url && (
                <div className="relative aspect-video bg-panel-b md:aspect-auto">
                  <Image unoptimized src={post.banner_url} alt="" fill sizes="(min-width: 1280px) 575px, (min-width: 768px) 46vw, 100vw" className="object-cover" />
                </div>
              )}
              <div className="flex min-w-0 flex-col items-start justify-center p-5 [overflow-wrap:anywhere] sm:p-8">
                <time dateTime={post.published_at} className="font-mono text-[13px] text-dim">{formatPostDate(post.published_at)}</time>
                <h3 className="mt-2 text-[1.625rem] leading-tight font-semibold tracking-[-0.015em] group-hover:text-accent-text">{post.title}</h3>
                <p className="mt-3 line-clamp-3 max-w-xl leading-relaxed text-muted">{post.excerpt}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent-text">
                  Read article <ArrowRightIcon aria-hidden="true" className="size-4" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {posts.length > 1 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 pr-16 sm:pr-0">
          <div role="group" aria-label="Choose a blog post" className="flex items-center">
            {posts.map((post, index) => (
              <button key={post.slug} type="button" aria-label={`Show post ${index + 1} of ${posts.length}`}
                aria-current={activeIndex === index ? "true" : undefined} aria-controls="home-blog-slides"
                className="group flex h-11 w-8 items-center justify-center rounded-lg hover:bg-surface-soft"
                onClick={() => goToSlide(index)}>
                <span aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-muted motion-safe:transition-[width,background-color] group-aria-[current=true]:w-5 group-aria-[current=true]:bg-accent" />
              </button>
            ))}
          </div>
          <span aria-live="polite" aria-atomic="true" className="sr-only sm:not-sr-only sm:ml-auto sm:font-mono sm:text-[13px] sm:tabular-nums sm:text-dim">
            <span className="sr-only">Post </span>{activeIndex + 1} of {posts.length}
          </span>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous blog post" aria-controls="home-blog-slides"
              className={controlClass} disabled={activeIndex === 0} onClick={() => goToSlide(activeIndex - 1)}>
              <ArrowLeftIcon aria-hidden="true" className="size-5" />
            </button>
            <button type="button" aria-label="Next blog post" aria-controls="home-blog-slides"
              className={controlClass} disabled={activeIndex === posts.length - 1} onClick={() => goToSlide(activeIndex + 1)}>
              <ArrowRightIcon aria-hidden="true" className="size-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
