"use client";

import { useActionState } from "react";
import type { BlogVisibilitySetting } from "@/lib/blog-post";
import { setBlogVisibility } from "./actions";

export default function BlogVisibilitySwitch({ setting, label, description, visible, unavailable }: {
  setting: BlogVisibilitySetting;
  label: string;
  description: string;
  visible: boolean | null;
  unavailable: boolean;
}) {
  const [state, action, pending] = useActionState(setBlogVisibility.bind(null, setting), { visible: visible === true });
  const ready = visible !== null && !unavailable;
  const labelId = `blog-visibility-${setting}`;

  return (
    <section aria-labelledby={labelId} className="px-4 py-4 sm:px-7">
      <div className="flex items-center justify-between gap-3 sm:gap-6">
        <div className="min-w-0">
          <h2 id={labelId} className="text-base font-semibold sm:text-lg">{label}</h2>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        <form action={action} className="flex shrink-0 items-center">
          <button type="submit" role="switch" aria-labelledby={labelId} aria-checked={state.visible}
            name="visible" value={state.visible ? "false" : "true"} disabled={pending || !ready}
            className="flex min-h-11 items-center rounded-lg disabled:cursor-not-allowed disabled:opacity-55">
            <span aria-hidden="true" className={`flex h-8 w-14 items-center rounded-full border p-1 transition-colors ${state.visible ? "border-accent bg-accent" : "border-border-soft bg-bg"}`}>
              <span className={`block size-5 rounded-full transition-transform ${state.visible ? "translate-x-6 bg-accent-ink" : "bg-muted"}`} />
            </span>
          </button>
          <span role="status" className="sr-only">{pending ? "Saving…" : state.visible ? "On" : "Off"}</span>
        </form>
      </div>
      {!ready && <p role="status" className="mt-3 text-sm text-muted">{unavailable ? "The setting could not be loaded. Refresh to try again." : "Run the Supabase blog menu migration to enable this switch."}</p>}
      {state.error && <p role="alert" className="mt-3 text-sm text-text">{state.error}</p>}
    </section>
  );
}
