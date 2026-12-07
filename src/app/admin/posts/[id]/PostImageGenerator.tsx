"use client";

import Image from "next/image";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { blogImageAltLimit, blogImageCountLimit, blogImagePromptLimit, formatBlogCost, type BlogImagePlacement } from "@/lib/blog-post";
import { buttonClass, inputClass, labelClass, primaryClass } from "../../controls";
import { uploadMedia } from "../../upload-media";
import { generateArticleImages } from "../image-actions";

type ImageBatch = {
  images: { index: number; preview: string }[];
  placement: BlogImagePlacement;
  description: string;
  missing: number;
  costUsd?: number | null;
};

export default function PostImageGenerator({ title, disabled, articleTooLong, onPendingChange, onUse }: {
  title: string;
  disabled: boolean;
  articleTooLong: boolean;
  onPendingChange: (pending: boolean) => void;
  onUse: (url: string, placement: BlogImagePlacement, description: string) => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [placement, setPlacement] = useState<BlogImagePlacement>("content");
  const [count, setCount] = useState(1);
  const [batch, setBatch] = useState<ImageBatch | null>(null);
  const [pending, setPending] = useState<"generate" | "save" | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean; costUsd?: number | null } | null>(null);
  const subject = prompt.trim() || title.trim();

  async function generateImages() {
    if (!subject || pending || disabled) return;
    setMessage(null);
    setPending("generate");
    onPendingChange(true);
    try {
      const result = await generateArticleImages(subject, placement, count);
      if (!result.previews) {
        setMessage({ text: result.error ?? "The image request failed. Try again.", error: true, costUsd: result.costUsd });
        return;
      }
      setBatch({
        images: result.previews.map((preview, index) => ({ index, preview })),
        placement, description: subject.slice(0, blogImageAltLimit),
        missing: count - result.previews.length, costUsd: result.costUsd,
      });
    } catch {
      setMessage({ text: "The image request failed. Try again.", error: true });
    } finally {
      setPending(null);
      onPendingChange(false);
    }
  }

  function removeImage(index: number) {
    setBatch((current) => current && { ...current, images: current.images.filter((image) => image.index !== index) });
  }

  async function saveImage(image: ImageBatch["images"][number], useInPost: boolean) {
    if (!batch || pending || disabled || (useInPost && batch.placement === "content" && articleTooLong)) return;
    setMessage(null);
    setPending("save");
    onPendingChange(true);
    try {
      const response = await fetch(image.preview);
      const file = new File([await response.blob()], "generated.webp", { type: "image/webp" });
      const { url, reused } = await uploadMedia(file);
      removeImage(image.index);
      if (useInPost) onUse(url, batch.placement, batch.description);
      if (reused) setMessage({ text: "Reused the saved image from the media library." });
      else if (!useInPost) setMessage({ text: "Image saved to the media library." });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "The image could not be saved. Try again.", error: true });
    } finally {
      setPending(null);
      onPendingChange(false);
    }
  }

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Image placement
          <select value={placement} onChange={(event) => setPlacement(event.target.value === "banner" ? "banner" : "content")} className={inputClass}>
            <option value="banner">Post banner</option>
            <option value="content">Article content</option>
          </select>
        </label>
        <label className={labelClass}>
          Number of images
          <select value={count} onChange={(event) => setCount(Number(event.target.value))} className={inputClass}>
            {Array.from({ length: blogImageCountLimit }, (_, index) => index + 1).map((quantity) => (
              <option key={quantity} value={quantity}>{quantity}</option>
            ))}
          </select>
        </label>
      </div>
      <label className={labelClass}>
        AI image prompt
        <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={2} maxLength={blogImagePromptLimit}
          placeholder="Describe an image or infographic, or leave blank to use the post title" className={inputClass} />
      </label>
      <button type="button" disabled={!subject || disabled} onClick={() => void generateImages()} className={`${buttonClass} justify-self-start`}>
        <SparklesIcon aria-hidden="true" className="size-4" />
        {pending === "generate" ? "Generating images…" : count === 1 ? "Generate image" : `Generate ${count} images`}
      </button>
      {batch && (
        <div className="grid gap-3">
          <div role="status" className="space-y-1 text-sm text-muted">
            <p>Estimated cost for this batch <span className="font-semibold tabular-nums text-text">
              {typeof batch.costUsd === "number" ? formatBlogCost(batch.costUsd) : "unavailable"}
            </span></p>
            {batch.missing > 0 && <p>Some requested images could not be previewed.</p>}
          </div>
          {batch.images.map((image) => (
            <section key={image.index} aria-label={`${batch.placement === "banner" ? "Banner option" : "Article image"} ${image.index + 1}`}
              className="grid justify-items-start gap-3 rounded-[5px] border border-border-soft p-3">
              <Image unoptimized src={image.preview} alt={batch.description} width={1536} height={batch.placement === "banner" ? 864 : 1024}
                className="h-auto w-full max-w-md rounded-[4px]" />
              <div className="flex flex-wrap gap-2">
                <button type="button" className={primaryClass} disabled={batch.placement === "content" && articleTooLong} onClick={() => void saveImage(image, true)}>
                  {batch.placement === "banner" ? "Save as banner" : "Save and insert"}
                </button>
                <button type="button" className={buttonClass} onClick={() => void saveImage(image, false)}>Save to media</button>
                <button type="button" className={buttonClass} onClick={() => removeImage(image.index)}>Discard</button>
              </div>
            </section>
          ))}
          {pending === "save" && <p role="status" className="text-sm text-muted">Saving image…</p>}
        </div>
      )}
      {message && (
        <div role={message.error ? "alert" : "status"} className="space-y-1 text-sm text-muted">
          <p>{message.text}</p>
          {message.costUsd === null && <p>Estimated image cost unavailable.</p>}
          {typeof message.costUsd === "number" && <p>Estimated image cost <span className="font-semibold tabular-nums text-text">{formatBlogCost(message.costUsd)}</span></p>}
        </div>
      )}
    </div>
  );
}
