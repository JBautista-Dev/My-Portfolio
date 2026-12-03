"use client";

import { useState } from "react";
import type { PortfolioMediaItem } from "@/lib/portfolio-media";
import ImageUpload from "../../ImageUpload";
import MediaLibrary from "../MediaLibrary";
import MediaDeleteDialog from "./MediaDeleteDialog";

export default function MediaLibraryManager() {
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<PortfolioMediaItem | null>(null);
  const [message, setMessage] = useState("");
  return (
    <div className="mt-6 grid gap-5">
      <ImageUpload label="Upload image" allowLibrary={false}
        onUpload={() => setRevision((value) => value + 1)} />
      {message && <p role="status" className="text-sm text-accent-text">{message}</p>}
      <MediaLibrary key={revision} onDelete={(image) => {
        setMessage("");
        setSelected(image);
      }} />
      {selected && <MediaDeleteDialog image={selected} onClose={() => setSelected(null)} onDeleted={() => {
        setSelected(null);
        setMessage("Image deleted from Media.");
        setRevision((value) => value + 1);
      }} />}
    </div>
  );
}
