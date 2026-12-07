"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import type { ContentField } from "@/lib/content-defaults";
import { editableContentSections, isSiteMedia, siteFieldLimit, type SiteContentSection } from "@/lib/site-editor";
import ImageUpload from "../ImageUpload";
import { inputClass, labelClass, primaryClass } from "../controls";
import { saveSiteCopy } from "./actions";

export default function SiteCopyEditor({ section, fields, values, projects = [] }: {
  section: SiteContentSection;
  fields: ContentField[];
  values: Record<string, string>;
  projects?: { id: number; title: string; href: string }[];
}) {
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [state, submit, saving] = useActionState(async (_state: { saved?: boolean; error?: string }, form: FormData) => {
    const result = await saveSiteCopy(section, form);
    if (result.saved) setEdits({});
    return result;
  }, {});
  const dirty = Object.keys(edits).some((key) => edits[key] !== values[key]);

  return (
    <form action={submit} aria-label={`${editableContentSections[section]} content`} className="mt-6 rounded-[6px] border border-border bg-panel-a p-5 sm:p-7">
      <h2 className="text-[15px] font-semibold">{editableContentSections[section]}</h2>
      <fieldset disabled={uploading || saving} className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2">
        <legend className="sr-only">Editable fields</legend>
        {fields.map(([key, , , label, kind]) => {
          const isTerminal = kind === "terminal";
          const isSkillHeading = kind === "skill-heading";
          const multiline = isTerminal || kind === "textarea";
          const help = isTerminal ? (
            <>Use the first line for the window title. Start each command with <code>$</code> followed by a space.</>
          ) : isSkillHeading ? (
            <>Use <code>|</code> between the heading and note.</>
          ) : null;
          const value = edits[key] ?? values[key];
          const name = edits[key] !== undefined && value !== values[key] ? key : undefined;
          const edit = (value: string) => setEdits((current) => ({ ...current, [key]: value }));
          const field = { id: key, name, value, maxLength: siteFieldLimit(kind), className: inputClass, "aria-describedby": help ? `${key}-help` : undefined };
          return (
            <div key={key} className={`grid content-start gap-2 ${multiline || isSkillHeading ? "sm:col-span-2" : ""}`}>
              <label htmlFor={key} className={labelClass}>{label}</label>
              {help && <p id={`${key}-help`} className="text-sm text-muted">{help}</p>}
              {multiline ? (
                <textarea {...field} rows={isTerminal ? 8 : 4} className={isTerminal ? `${inputClass} font-mono` : inputClass}
                  spellCheck={isTerminal ? false : undefined}
                  onChange={(event) => edit(event.target.value)} />
              ) : kind === "project" ? (
                <FeaturedProjectSelect id={key} name={name} value={value} projects={projects} onChange={edit} />
              ) : (
                <input {...field} type={kind === "email" ? "email" : "text"} onChange={(event) => edit(event.target.value)} />
              )}
              {kind === "image" && (
                <div className="grid justify-items-start gap-3">
                  {value && isSiteMedia(value) && <Image unoptimized src={value} alt="Current image" width={480} height={180}
                    className="h-24 w-auto max-w-full rounded-[5px] border border-border object-contain" />}
                  <ImageUpload label={`Upload ${label.toLowerCase()}`} onUpload={edit} onPendingChange={setUploading} />
                </div>
              )}
            </div>
          );
        })}
      </fieldset>
      {/* Status bar: stays at the bottom of the viewport while editing. */}
      <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border bg-panel-a px-4 py-2 font-mono text-xs text-muted sm:-mx-8 sm:px-8">
        <span role="status" className="flex items-center gap-2">
          <span aria-hidden="true" className={`size-1.5 rounded-full ${state.error ? "bg-danger" : dirty ? "bg-warning" : "bg-accent"}`} />
          {saving ? "Saving…" : dirty ? "Unsaved changes" : state.saved ? "Content saved" : "No changes"}
        </span>
        {state.error && <span role="alert" className="text-danger">{state.error}</span>}
        <span className="ml-auto hidden text-dim sm:inline"><kbd>⌘S</kbd> save</span>
        <button type="submit" data-shortcut-save="" className={primaryClass} disabled={saving || uploading || !dirty}>{saving ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  );
}

function FeaturedProjectSelect({ id, name, value, projects, onChange }: {
  id: string;
  name?: string;
  value: string;
  projects: { id: number; title: string; href: string }[];
  onChange: (value: string) => void;
}) {
  const selected = projects.find((project) => String(project.id) === value || project.href === value);
  return (
    <select id={id} name={name} value={selected?.id ?? value} className={inputClass} onChange={(event) => onChange(event.target.value)}>
      <option value="">No featured project</option>
      {value && !selected && <option value={value}>{value}</option>}
      {projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
    </select>
  );
}
