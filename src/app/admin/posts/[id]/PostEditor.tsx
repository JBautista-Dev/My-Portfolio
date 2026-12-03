"use client";

import Link from "next/link";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { useActionState, useState, useTransition } from "react";
import BlogMarkdown from "@/app/components/BlogMarkdown";
import { draftInputLimits, escapeMarkdownLabel, formatPostDateTime, postLimits, toPostSlug, toScheduleInput, type BlogPost } from "@/lib/blog-post";
import { generateDraft, savePost } from "../../actions";
import { buttonClass, inputClass, labelClass, primaryClass } from "../../controls";
import ImageUpload from "../../ImageUpload";

const draftCostFormat = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: 4, maximumFractionDigits: 4,
});

export default function PostEditor({ id, post, aiEnabled }: { id: string; post: BlogPost | null; aiEnabled: boolean }) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [schedule, setSchedule] = useState(toScheduleInput(post?.scheduled_at ?? null));
  const [preview, setPreview] = useState(false);
  const [imageAlt, setImageAlt] = useState("");
  const [imageMessage, setImageMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [draftMessage, setDraftMessage] = useState<{ text: string; error?: boolean; costUsd?: number | null } | null>(null);
  const [generating, startGeneration] = useTransition();
  const [saveState, submitPost, saving] = useActionState(savePost.bind(null, id, post?.updated_at ?? null), {});
  const busy = saving || generating || uploading;
  const isPublished = post?.status === "published";
  const saveLabel = post?.status === "draft" || !post ? "Save draft" : "Save changes";

  function addArticleImage(url: string) {
    const article = `${body.trimEnd()}\n\n![${escapeMarkdownLabel(imageAlt)}](<${url}>)`.trimStart();
    if (article.length > postLimits.body) {
      setImageMessage("The article is too long to add an image. Shorten it and try again.");
      return;
    }
    setBody(article);
    setImageAlt("");
    setImageMessage("Image added at the end of the article.");
  }

  function draftFromNotes(form: FormData) {
    const topic = String(form.get("topic") ?? "");
    const notes = String(form.get("notes") ?? "");
    const sources = String(form.get("sources") ?? "");
    setDraftMessage(null);

    startGeneration(async () => {
      try {
        const result = await generateDraft(topic, notes, sources);
        const costUsd = "costUsd" in result ? result.costUsd : undefined;
        if (!("draft" in result) || !result.draft) {
          setDraftMessage({ text: result.error ?? "The draft request failed. Try again.", error: true, costUsd });
          return;
        }

        setTitle(result.draft.title);
        setExcerpt(result.draft.excerpt);
        setBody(result.draft.body);
        setPreview(false);
        setImageMessage("");
        const text = result.uncited
          ? `Draft added to the editor. ${result.uncited} of the requested links did not appear in its citations. Review the sources before publishing.`
          : "Draft added to the editor. Review it before saving or publishing.";
        setDraftMessage({ text, costUsd });
      } catch {
        setDraftMessage({ text: "The draft request failed. Try again.", error: true });
      }
    });
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <form action={submitPost} className="contents">
        <fieldset disabled={busy} className="min-w-0 rounded-2xl border border-border-soft bg-panel-a lg:row-span-2">
          <legend className="sr-only">Post content</legend>
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3 sm:px-6">
            <span className="font-semibold">Content</span>
            <div className="flex gap-1" role="group" aria-label="Editor view">
              <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)} className={`${buttonClass} aria-pressed:bg-surface-soft`}>Write</button>
              <button type="button" aria-pressed={preview} onClick={() => setPreview(true)} className={`${buttonClass} aria-pressed:bg-surface-soft`}>Preview</button>
            </div>
          </div>
          <div hidden={preview} className={preview ? "hidden" : "grid gap-5 p-5 sm:p-6"}>
            <label className={labelClass}>
              Title
              <input name="title" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={postLimits.title} className={inputClass} />
            </label>
            <label className={labelClass}>
              URL slug
              <input name="slug" value={slug} onChange={(event) => setSlug(event.target.value)} placeholder={toPostSlug(title) || "post-title"} maxLength={postLimits.slug} className={inputClass} />
              {!post && <span className="font-normal text-muted">Leave blank to use the title.</span>}
            </label>
            <label className={labelClass}>
              Excerpt
              <textarea name="excerpt" value={excerpt} onChange={(event) => setExcerpt(event.target.value)} rows={3} maxLength={postLimits.excerpt} className={inputClass} />
            </label>
            <label className={labelClass}>
              Article (Markdown)
              <textarea name="body" value={body} onChange={(event) => setBody(event.target.value)} rows={16} maxLength={postLimits.body} className={`${inputClass} font-mono text-sm leading-relaxed`} />
            </label>
            <div className="flex flex-wrap items-end gap-3 border-t border-border pt-5">
              <label className={`${labelClass} min-w-48 grow`}>
                Image description (alt text)
                <input value={imageAlt} onChange={(event) => setImageAlt(event.target.value)} maxLength={200} className={inputClass} />
              </label>
              <ImageUpload label="Add image" onUpload={addArticleImage} onPendingChange={setUploading} />
              {imageMessage && <p role="status" className="w-full text-sm text-muted">{imageMessage}</p>}
            </div>
          </div>
          {preview && (
            <article className="min-h-64 p-5 [overflow-wrap:anywhere] sm:p-6">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title || "Untitled post"}</h2>
              {excerpt && <p className="mt-3 text-lg text-muted">{excerpt}</p>}
              {body ? <div className="mt-6"><BlogMarkdown body={body} /></div> : <p className="mt-6 text-muted">Write an article to preview it here.</p>}
            </article>
          )}
        </fieldset>

        <fieldset disabled={busy} className="min-w-0 rounded-2xl border border-border-soft bg-panel-a p-5 lg:col-start-2 lg:row-start-1">
          <legend className="sr-only">Publishing controls</legend>
          <h2 className="text-lg font-semibold">Publishing</h2>
          {post?.scheduled_at && <p className="mt-2 text-sm text-muted">Scheduled for {formatPostDateTime(post.scheduled_at)} PHT.</p>}
          {isPublished && <Link href={`/blog/${post.slug}`} className="mt-2 inline-block text-sm font-medium text-accent-text hover:underline">View published post</Link>}
          <div className="mt-4 grid gap-2.5">
            <button name="intent" value="save" disabled={!title.trim()} className={isPublished ? primaryClass : buttonClass}>{saving ? "Saving…" : saveLabel}</button>
            {!isPublished && (
              <>
                <button name="intent" value="publish" disabled={!title.trim()} className={primaryClass}>Publish now</button>
                <div className="mt-2 grid gap-2.5 border-t border-border pt-4">
                  <label className={labelClass}>
                    Publish time (PHT)
                    <input name="schedule" type="datetime-local" value={schedule} onChange={(event) => setSchedule(event.target.value)} className={`${inputClass} text-sm [color-scheme:var(--control-color-scheme)]`} />
                  </label>
                  <button name="intent" value="schedule" disabled={!title.trim() || !schedule} className={buttonClass}>{post?.scheduled_at ? "Reschedule" : "Schedule post"}</button>
                </div>
              </>
            )}
            {(isPublished || post?.status === "scheduled") && (
              <button name="intent" value="draft" disabled={!title.trim()} className={buttonClass}>{isPublished ? "Unpublish" : "Cancel schedule"}</button>
            )}
          </div>
          {saveState.error && <p role="alert" className="mt-4 text-sm font-medium text-text">{saveState.error}</p>}
        </fieldset>
      </form>

      <section id="ai-draft" aria-labelledby="draft-heading" className="rounded-2xl border border-border-soft bg-panel-a p-5 lg:col-start-2">
        <h2 id="draft-heading" className="flex items-center gap-2 text-lg font-semibold"><SparklesIcon aria-hidden="true" className="size-4 text-accent-text" /> AI draft</h2>
        {aiEnabled ? (
          <form onSubmit={(event) => {
            event.preventDefault();
            draftFromNotes(new FormData(event.currentTarget));
          }} className="mt-4">
            <fieldset disabled={busy} className="grid min-w-0 gap-3.5">
              <legend className="sr-only">AI draft inputs</legend>
              <label className={labelClass}>
                Topic
                <input name="topic" list="blog-topics" maxLength={draftInputLimits.topic} placeholder="Choose or enter a topic" className={inputClass} />
              </label>
              <datalist id="blog-topics">
                <option value="Building with HubSpot CMS" />
                <option value="WordPress development" />
                <option value="Front-end development" />
                <option value="Lessons from a portfolio project" />
              </datalist>
              <label className={labelClass}>
                Reference websites
                <textarea name="sources" rows={3} maxLength={draftInputLimits.sources * (draftInputLimits.sourceUrl + 2)} placeholder="https://example.com/article" className={inputClass} />
                <span className="font-normal text-muted">Up to {draftInputLimits.sources} public links, one per line. Leave the topic blank to use the websites as the starting point.</span>
              </label>
              <label className={labelClass}>
                Notes
                <textarea name="notes" rows={4} maxLength={draftInputLimits.notes} placeholder="Details, examples, or lessons to include" className={inputClass} />
              </label>
              {(title || excerpt || body) && <p className="text-sm text-muted">Generating replaces the title, excerpt, and article in the editor.</p>}
              <button type="submit" className={buttonClass}>{generating ? "Generating…" : "Generate draft"}</button>
            </fieldset>
          </form>
        ) : <p className="mt-3 text-sm text-muted">Set OPENAI_API_KEY on the server to enable draft generation.</p>}
        {draftMessage && (
          <div role={draftMessage.error ? "alert" : "status"} className="mt-3 space-y-2 text-sm">
            <p className={draftMessage.error ? "text-text" : "text-accent-text"}>{draftMessage.text}</p>
            {draftMessage.costUsd === null && <p className="text-muted">Estimated generation cost unavailable.</p>}
            {typeof draftMessage.costUsd === "number" && (
              <dl className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                <dt className="text-muted">Estimated generation cost</dt>
                <dd className="font-semibold tabular-nums text-text">
                  {draftMessage.costUsd > 0 && draftMessage.costUsd < 0.0001 ? "<$0.0001" : draftCostFormat.format(draftMessage.costUsd)} USD
                </dd>
              </dl>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
