"use client";

import { useActionState, useState } from "react";
import { siteCollections, type SiteCollection, type SiteCollectionRow } from "@/lib/site-editor";
import { buttonClass, inputClass, labelClass, primaryClass } from "../controls";
import { saveSiteCollection } from "./actions";

type EditableRow = SiteCollectionRow & { rowKey: string };
type CollectionDraft = { rows: EditableRow[]; expected: SiteCollectionRow[] };

export default function SiteCollectionEditor({ collection, rows, expected }: {
  collection: SiteCollection;
  rows: SiteCollectionRow[];
  expected: SiteCollectionRow[];
}) {
  const [draft, setDraft] = useState<CollectionDraft | null>(null);
  const config = siteCollections[collection];
  const fields = draft?.rows ?? rows.map((row, index) => ({ ...row, rowKey: row.id === null ? `default-${index}` : `saved-${row.id}` }));
  const links = collection === "nav_links" || collection === "social_links";
  const skills = collection === "skills";
  const [state, submit, saving] = useActionState(async (_state: { saved?: boolean; error?: string }, form: FormData) => {
    const result = await saveSiteCollection(collection, form);
    if (result.saved) setDraft(null);
    return result;
  }, {});

  function changeRows(rows: EditableRow[]) {
    setDraft((current) => ({ rows, expected: current?.expected ?? expected }));
  }

  function edit(index: number, change: Partial<SiteCollectionRow>) {
    changeRows(fields.map((row, position) => position === index ? { ...row, ...change } : row));
  }

  function move(from: number, to: number) {
    const next = [...fields];
    [next[from], next[to]] = [next[to], next[from]];
    changeRows(next);
  }

  return (
    <form action={submit} aria-label={config.title} className="mt-6 rounded-[6px] border border-border-soft bg-panel-a p-5 sm:p-7">
      <h2 className="text-xl font-semibold">{config.title}</h2>
      <input type="hidden" name="expected" value={JSON.stringify(draft?.expected ?? expected)} />
      <input type="hidden" name="entries" value={JSON.stringify(fields)} />
      <fieldset disabled={saving} className="mt-4 min-w-0">
        <legend className="sr-only">Items in display order</legend>
        <ul className="grid gap-3">
          {fields.map((row, index) => (
            <li key={row.rowKey} className="grid gap-3 rounded-[6px] border border-border-soft p-3 sm:p-4">
              <div className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
                <label className={labelClass}>
                  {config.label}
                  <input className={inputClass} maxLength={100} required value={row[config.field] ?? ""}
                    onChange={(event) => edit(index, { [config.field]: event.target.value })} />
                </label>
                {links && <label className={labelClass}>Link<input className={inputClass} required maxLength={2048} value={row.href ?? ""}
                  onChange={(event) => edit(index, { href: event.target.value })} /></label>}
                {skills && <label className={labelClass}>Category<select className={inputClass} value={row.category ?? "core"}
                  onChange={(event) => edit(index, { category: event.target.value })}>
                  <option value="core">Core stack</option><option value="working">Working knowledge</option>
                </select></label>}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={buttonClass} disabled={index === 0} aria-label={`Move item ${index + 1} up`} onClick={() => move(index, index - 1)}>Up</button>
                <button type="button" className={buttonClass} disabled={index === fields.length - 1} aria-label={`Move item ${index + 1} down`} onClick={() => move(index, index + 1)}>Down</button>
                <button type="button" className={buttonClass} aria-label={`Remove item ${index + 1}`} onClick={() => changeRows(fields.filter((_, position) => position !== index))}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
        {!fields.length && <p className="text-sm text-muted">This list is empty.</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-5">
          <button type="button" className={buttonClass} disabled={fields.length >= 200}
            onClick={() => changeRows([...fields, { id: null, rowKey: crypto.randomUUID(), category: "core" }])}>Add item</button>
          <button type="submit" className={primaryClass} disabled={draft === null}>{saving ? "Saving…" : "Save list"}</button>
          {state.saved && draft === null && <span role="status" className="text-sm font-medium text-accent-text">List saved.</span>}
          {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
        </div>
      </fieldset>
    </form>
  );
}
