"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import type { MediaDeletionReview, PortfolioMediaItem } from "@/lib/portfolio-media";
import { buttonClass } from "../../controls";

const usageError = "Image usage could not be checked. Try again before deleting it.";
const deleteError = "The image could not be deleted. Try again.";

export default function MediaDeleteDialog({ image, onClose, onDeleted }: {
  image: PortfolioMediaItem;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [review, setReview] = useState<MediaDeletionReview | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const endpoint = `/admin/media?image=${encodeURIComponent(image.name)}`;

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function checkUsage() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result) throw new Error(result?.error || usageError);
        setReview(result);
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : usageError);
      }
    }
    void checkUsage();
    return () => controller.abort();
  }, [endpoint, retry]);

  function cancel() {
    dialog.current?.close();
    onClose();
  }

  async function removeImage() {
    if (!review || deleting) return;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`${endpoint}&confirmation=${encodeURIComponent(review.confirmation)}`, { method: "DELETE" });
      if (response.status === 204) {
        dialog.current?.close();
        onDeleted();
        return;
      }
      const result = await response.json().catch(() => null);
      if (response.status === 409) setReview(result);
      throw new Error(result?.error || deleteError);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : deleteError);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby={heading} onCancel={(event) => {
      event.preventDefault();
      if (!deleting) cancel();
    }} className="m-auto max-h-[85vh] w-[calc(100%_-_2rem)] max-w-xl overflow-auto rounded-[6px] border border-border-soft bg-panel-a p-5 text-text backdrop:bg-black/65 sm:p-6">
      <h2 id={heading} className="text-xl font-semibold">Delete this image?</h2>
      <p className="mt-2 text-sm text-muted">This permanently removes the file from Media.</p>
      <Image unoptimized src={image.url} alt="Image selected for deletion" width={320} height={160}
        className="mt-4 h-36 w-full rounded-[5px] border border-border-soft bg-bg object-contain" />

      {!review && !error && <p role="status" className="mt-4 text-sm text-muted">Checking where this image is used…</p>}
      {error && <p role="alert" className="mt-4 text-sm font-medium text-danger">{error}</p>}
      {review && (review.usages.length > 0 ? (
        <div className="mt-4 space-y-2 text-sm">
          <p className="font-medium">Deleting this file can break images or links in these locations.</p>
          <ul className="max-h-52 divide-y divide-border-soft overflow-auto rounded-[5px] border border-border-soft">
            {review.usages.map(({ id, title, detail, href }) => (
              <li key={id} className="px-3 py-2.5">
                <a href={href} target="_blank" rel="noreferrer" className="font-medium underline decoration-border-strong underline-offset-2 hover:text-accent-text">{title}</a>
                <p className="text-muted">{detail}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : <p className="mt-4 text-sm text-muted">No saved references were found.</p>)}

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" className={buttonClass} disabled={deleting} onClick={cancel}>Cancel</button>
        {!review && error && <button type="button" className={buttonClass} onClick={() => {
          setError("");
          setRetry((value) => value + 1);
        }}>Check again</button>}
        {review && <button type="button" className={`${buttonClass} border-danger text-danger hover:bg-surface-soft`}
          disabled={deleting} onClick={() => void removeImage()}>
          {deleting ? "Deleting…" : review.usages.length > 0 ? "Delete anyway" : "Delete image"}
        </button>}
      </div>
    </dialog>
  );
}
