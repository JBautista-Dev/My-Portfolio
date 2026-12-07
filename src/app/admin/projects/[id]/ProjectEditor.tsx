"use client";

import { useActionState, useState } from "react";
import ProjectImage from "@/app/components/ProjectImage";
import { projectLimits, type AdminProject } from "@/lib/admin-project";
import { isProjectImageFit, isProjectImagePosition, projectImageClass, projectImageFits, projectImagePositions } from "@/lib/project-image-settings";
import ImageUpload from "../../ImageUpload";
import { buttonClass, inputClass, labelClass, primaryClass } from "../../controls";
import { saveProject } from "../actions";

export default function ProjectEditor({ project, version }: { project: AdminProject | null; version: string }) {
  const [fields, setFields] = useState({
    title: project?.title ?? "",
    description: project?.description ?? "",
    href: project?.href ?? "",
    linkLabel: project?.thumb.replace(/^→\s*/, "") ?? "",
    tags: project?.tags.join(", ") ?? "",
    sortOrder: String(project?.sort_order ?? 0),
    published: project?.published ?? false,
    contain: project?.contain ?? false,
  });
  const [logo, setLogo] = useState(project?.logo ?? "");
  const [thumbnail, setThumbnail] = useState(project?.thumbnail ?? "");
  const [imageFit, setImageFit] = useState(project?.image_fit ?? "cover");
  const [imagePosition, setImagePosition] = useState(project?.image_position ?? "center");
  const cover = thumbnail || logo;
  const [uploading, setUploading] = useState(false);
  const [state, action, saving] = useActionState(saveProject.bind(null, project ? String(project.id) : null, version), {});

  function change<K extends keyof typeof fields>(key: K, value: (typeof fields)[K]) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  return (
    <form action={action}>
      <fieldset disabled={saving || uploading} className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <legend className="sr-only">Project details</legend>
        <div className="grid gap-5 rounded-[6px] border border-border bg-panel-a p-5 sm:p-6">
          <label className={labelClass}>
            Title
            <input name="title" required maxLength={projectLimits.title} value={fields.title} onChange={(event) => change("title", event.target.value)} className={inputClass} />
          </label>
          <label className={labelClass}>
            Description
            <textarea name="description" required maxLength={projectLimits.description} rows={5} value={fields.description} onChange={(event) => change("description", event.target.value)} className={inputClass} />
          </label>
          <label className={labelClass}>
            Project link
            <input name="href" type="url" required maxLength={projectLimits.url} value={fields.href} onChange={(event) => change("href", event.target.value)} className={inputClass} placeholder="https://example.com" />
          </label>
          <label className={labelClass}>
            Link label
            <input name="linkLabel" maxLength={projectLimits.linkLabel} value={fields.linkLabel} onChange={(event) => change("linkLabel", event.target.value)} className={inputClass} placeholder="Visit project" />
          </label>
          <label className={labelClass}>
            Tags
            <input name="tags" maxLength={projectLimits.tags} value={fields.tags} onChange={(event) => change("tags", event.target.value)} className={inputClass} placeholder="HubSpot, JavaScript, CSS" />
          </label>
          <label className={labelClass}>
            Display order
            <input name="sortOrder" type="number" step={1} value={fields.sortOrder} onChange={(event) => change("sortOrder", event.target.value)} className={`${inputClass} max-w-32`} />
            <span className="font-normal text-muted">Lower numbers appear first.</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm font-medium">
            <input name="published" type="checkbox" checked={fields.published} onChange={(event) => change("published", event.target.checked)} className="size-4 accent-accent" />
            Show on the portfolio
          </label>
          <div>
            <button type="submit" data-shortcut-save="" className={primaryClass}>{saving ? "Saving…" : "Save project"}</button>
            {state.error && <p role="alert" className="mt-3 text-sm text-danger">{state.error}</p>}
          </div>
        </div>

        <section aria-labelledby="project-images" className="grid gap-5 rounded-[6px] border border-border bg-panel-a p-5 sm:p-6">
          <div>
            <h2 id="project-images" className="text-[15px] font-semibold">Project images</h2>
            <p className="mt-1 text-sm text-muted">JPEG, PNG, or WebP up to 4 MB.</p>
          </div>
          <input type="hidden" name="thumbnail" value={thumbnail} />
          <input type="hidden" name="logo" value={logo} />
          {cover && (
            <div className="relative aspect-video overflow-hidden rounded-[5px] border border-border bg-bg">
              <ProjectImage src={cover} sizes="300px" className={projectImageClass(imageFit, imagePosition)} />
            </div>
          )}
          <div className="flex flex-wrap items-start gap-2">
            <ImageUpload label={thumbnail ? "Replace featured image" : "Upload featured image"} onUpload={setThumbnail} onPendingChange={setUploading} />
            {thumbnail && <button type="button" onClick={() => setThumbnail("")} className={buttonClass}>Remove featured image</button>}
          </div>
          <label className={labelClass}>
            Featured image fit
            <select name="imageFit" value={imageFit}
              onChange={({ target: { value } }) => { if (isProjectImageFit(value)) setImageFit(value); }} className={inputClass}>
              {Object.entries(projectImageFits).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
            </select>
            <span className="font-normal text-muted">{projectImageFits[imageFit].hint}</span>
          </label>
          <label className={labelClass}>
            Featured image position
            <select name="imagePosition" value={imagePosition}
              onChange={({ target: { value } }) => { if (isProjectImagePosition(value)) setImagePosition(value); }} className={inputClass}>
              {Object.entries(projectImagePositions).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
            </select>
          </label>
          <div className="grid gap-3 border-t border-border pt-5">
            {logo && (
              <div className="relative aspect-[10/7] w-24 overflow-hidden rounded-[5px] border border-border bg-bg">
                <ProjectImage src={logo} sizes="96px" className={fields.contain ? "bg-black object-contain p-2" : "object-cover"} />
              </div>
            )}
            <div className="flex flex-wrap items-start gap-2">
              <ImageUpload label={logo ? "Replace logo" : "Upload logo"} onUpload={setLogo} onPendingChange={setUploading} />
              {logo && <button type="button" onClick={() => setLogo("")} className={buttonClass}>Remove logo</button>}
            </div>
            <p className="text-sm text-muted">The project card uses the logo when there’s no featured image.</p>
            {logo && (
              <label className="flex items-center gap-2.5 text-sm font-medium">
                <input name="contain" type="checkbox" checked={fields.contain} onChange={(event) => change("contain", event.target.checked)} className="size-4 accent-accent" />
                Fit the entire logo in the tile
              </label>
            )}
          </div>
        </section>
      </fieldset>
    </form>
  );
}
