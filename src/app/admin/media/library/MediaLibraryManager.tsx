"use client";

import { useState } from "react";
import ImageUpload from "../../ImageUpload";
import MediaLibrary from "../MediaLibrary";

export default function MediaLibraryManager() {
  const [revision, setRevision] = useState(0);
  return (
    <div className="mt-6 grid gap-5">
      <ImageUpload label="Upload image" allowLibrary={false}
        onUpload={() => setRevision((value) => value + 1)} />
      {revision > 0 && <p role="status" className="text-sm text-accent-text">Image saved to the media library.</p>}
      <MediaLibrary key={revision} />
    </div>
  );
}
