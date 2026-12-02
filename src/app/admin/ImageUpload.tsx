"use client";

import { PhotoIcon } from "@heroicons/react/24/outline";
import { useId, useState } from "react";
import { maxPortfolioImageBytes, portfolioImageTypes } from "@/lib/portfolio-media";
import { buttonClass } from "./controls";

export default function ImageUpload({ label, onUpload, onPendingChange }: {
  label: string;
  onUpload: (url: string) => void;
  onPendingChange: (pending: boolean) => void;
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
    onPendingChange(true);
    try {
      const form = new FormData();
      form.set("image", file);
      const response = await fetch("/admin/media", { method: "POST", body: form });
      const result: { url?: string; error?: string } = await response.json();
      if (!response.ok || !result.url) {
        setError(result.error || "The image could not be uploaded. Try again.");
        return;
      }
      onUpload(result.url);
    } catch {
      setError("The image could not be uploaded. Try again.");
    } finally {
      setUploading(false);
      onPendingChange(false);
    }
  }

  return (
    <div>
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
      {uploading && <span className="sr-only" role="status">Uploading image</span>}
      {error && <p role="alert" className="mt-2 text-sm text-text">{error}</p>}
    </div>
  );
}
