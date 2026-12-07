"use client";

import Image from "next/image";
import { TrashIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import type { PortfolioMediaItem } from "@/lib/portfolio-media";
import { buttonClass } from "../controls";

type MediaPage = { images: PortfolioMediaItem[]; nextOffset: number | null };
const uploadDate = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" });

async function fetchPage(offset: number, signal?: AbortSignal): Promise<MediaPage> {
  const response = await fetch(`/admin/media?offset=${offset}`, { signal });
  if (!response.ok) throw new Error("Media could not be loaded");
  return response.json();
}

export default function MediaLibrary({ onChoose, onDelete }: {
  onChoose?: (url: string) => void;
  onDelete?: (image: PortfolioMediaItem) => void;
}) {
  const [page, setPage] = useState<MediaPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchPage(0, controller.signal).then(setPage).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [retry]);

  async function loadMore() {
    if (!page || page.nextOffset === null || loading) return;
    setLoading(true);
    setFailed(false);
    try {
      const next = await fetchPage(page.nextOffset);
      const urls = new Set(page.images.map(({ url }) => url));
      setPage({ images: [...page.images, ...next.images.filter(({ url }) => !urls.has(url))], nextOffset: next.nextOffset });
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div aria-busy={loading}>
      {!page && loading && <p role="status" className="text-sm text-muted">Loading media…</p>}
      {page?.images.length === 0 && <p className="text-sm text-muted">No saved images yet.</p>}
      {Boolean(page?.images.length) && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {page?.images.map((image) => {
            const { url, createdAt } = image;
            const thumbnail = (
              <>
                <Image unoptimized src={url} alt="" width={320} height={240}
                  className="aspect-[4/3] w-full bg-bg object-cover" />
                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1 p-2 text-xs text-muted">
                  {onChoose && <span className="font-semibold text-text">Use image</span>}
                  {uploadDate.format(new Date(createdAt))}
                </span>
              </>
            );
            const cardClass = "block w-full overflow-hidden rounded-[5px] border border-border-soft bg-panel-a text-left hover:border-accent-text";
            return (
              <li key={url}>
                {onChoose ? (
                  <button type="button" aria-label={`Use image saved ${uploadDate.format(new Date(createdAt))}`} className={cardClass}
                    onClick={() => onChoose(url)}>{thumbnail}</button>
                ) : (
                  <a href={url} target="_blank" rel="noreferrer" aria-label={`Open image saved ${uploadDate.format(new Date(createdAt))}`} className={cardClass}>
                    {thumbnail}
                  </a>
                )}
                {onDelete && (
                  <button type="button" aria-label={`Delete image saved ${uploadDate.format(new Date(createdAt))}`}
                    onClick={() => onDelete(image)} className={`${buttonClass} mt-2 w-full px-2`}>
                    <TrashIcon aria-hidden="true" className="size-4" /> Delete
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {failed && <p role="alert" className="mt-3 text-sm text-danger">The media library could not be loaded.</p>}
      {failed && !page && (
        <button type="button" className={`${buttonClass} mt-3`} onClick={() => {
          setLoading(true);
          setFailed(false);
          setRetry((value) => value + 1);
        }}>Try again</button>
      )}
      {page && page.nextOffset !== null && (
        <button type="button" className={`${buttonClass} mt-4`} disabled={loading} onClick={() => void loadMore()}>
          {loading ? "Loading…" : "Load more"}
        </button>
      )}
    </div>
  );
}
