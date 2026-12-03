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
  const [error, setError] = useState("");

  async function upload(file: File) {
    setError("");
    if (file.size > maxPortfolioImageBytes) {
      setError("Choose an image up to 4 MB.");
      return;
    }

    setUploading(true);
    onPendingChange?.(true);
    try {
      onUpload(await uploadMedia(file));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The image could not be uploaded. Try again.");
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
        setError("");
        onUpload(url);
      }} />}
      {uploading && <span className="sr-only" role="status">Uploading image</span>}
      {error && <p role="alert" className="w-full text-sm text-text">{error}</p>}
    </div>
  );
}
