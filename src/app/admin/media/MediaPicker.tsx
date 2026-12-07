"use client";

import { useId, useRef, useState } from "react";
import { buttonClass } from "../controls";
import MediaLibrary from "./MediaLibrary";

export default function MediaPicker({ onChoose, disabled }: { onChoose: (url: string) => void; disabled: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className={buttonClass} disabled={disabled} onClick={() => {
        dialog.current?.showModal();
        setOpen(true);
      }}>Choose from media</button>
      <dialog ref={dialog} aria-labelledby={heading} onClose={() => setOpen(false)}
        className="m-auto max-h-[85vh] w-[calc(100%_-_2rem)] max-w-3xl overflow-auto rounded-[6px] border border-border-soft bg-panel-a p-5 text-text backdrop:bg-black/65 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id={heading} className="text-xl font-semibold">Media library</h2>
          <button type="button" className={buttonClass} onClick={() => dialog.current?.close()}>Close</button>
        </div>
        {open && <MediaLibrary onChoose={(url) => {
          onChoose(url);
          dialog.current?.close();
        }} />}
      </dialog>
    </>
  );
}
