"use client";

import { PhotoIcon } from "@heroicons/react/24/outline";
import { useId, useState } from "react";
import { maxPortfolioImageBytes, portfolioImageTypes } from "@/lib/portfolio-media";
import { buttonClass } from "./controls";
import MediaPicker from "./media/MediaPicker";
import { uploadMedia } from "./upload-media";

export default function ImageUpload({ label, onUpload, onPendingChange, allowLibrary = true }: {
  label: string;
  onUpload: (url: string) => void;
  onPendingChange?: (pending: boolean) => void;
  allowLibrary?: boolean;
}) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();

  async function upload(file: File) {
    setMessage(undefined);
    if (file.size > maxPortfolioImageBytes) {
      setMessage({ text: "Choose an image up to 4 MB.", error: true });
      return;
    }

    setUploading(true);
    onPendingChange?.(true);
    try {
      const { url, reused } = await uploadMedia(file);
      onUpload(url);
      if (reused) setMessage({ text: "Reused the saved image from the media library." });
      else if (!allowLibrary) setMessage({ text: "Image saved to the media library." });
    } catch (failure) {
      setMessage({ text: failure instanceof Error ? failure.message : "The image could not be uploaded. Try again.", error: true });
    } finally {
      setUploading(false);
      onPendingChange?.(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <input id={inputId} type="file" accept={portfolioImageTypes.join(",")} className="peer sr-only" disabled={uploading}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void upload(file);
        }}
      />
      <label htmlFor={inputId} className={`${buttonClass} cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent-text peer-disabled:pointer-events-none peer-disabled:opacity-60`}>
        <PhotoIcon aria-hidden="true" className="size-4" /> {uploading ? "Uploading…" : label}
      </label>
      {allowLibrary && <MediaPicker disabled={uploading} onChoose={(url) => {
        setMessage(undefined);
        onUpload(url);
      }} />}
      {uploading && <span className="sr-only" role="status">Uploading image</span>}
      {message && <p role={message.error ? "alert" : "status"} className={`w-full text-sm ${message.error ? "text-text" : "text-accent-text"}`}>{message.text}</p>}
    </div>
  );
}
