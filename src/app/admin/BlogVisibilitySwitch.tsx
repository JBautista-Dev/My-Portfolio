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
    <section aria-labelledby={labelId} className="px-5 py-4 sm:px-7">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id={labelId} className="text-lg font-semibold">{label}</h2>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        <form action={action} className="flex items-center gap-3">
          <button type="submit" role="switch" aria-labelledby={labelId} aria-checked={state.visible}
            name="visible" value={state.visible ? "false" : "true"} disabled={pending || !ready}
            className={`relative h-8 w-14 rounded-full border p-1 transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${state.visible ? "border-accent bg-accent" : "border-border-soft bg-bg"}`}>
            <span aria-hidden="true" className={`block size-5 rounded-full transition-transform ${state.visible ? "translate-x-6 bg-accent-ink" : "bg-muted"}`} />
          </button>
          <span role="status" className="min-w-16 text-sm text-muted">{pending ? "Saving…" : state.visible ? "On" : "Off"}</span>
        </form>
      </div>
      {!ready && <p role="status" className="mt-3 text-sm text-muted">{unavailable ? "The setting could not be loaded. Refresh to try again." : "Run the Supabase blog menu migration to enable this switch."}</p>}
      {state.error && <p role="alert" className="mt-3 text-sm text-text">{state.error}</p>}
    </section>
  );
}
