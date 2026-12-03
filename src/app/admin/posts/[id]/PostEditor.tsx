"use client";

import Image from "next/image";
import Link from "next/link";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import BlogMarkdown from "@/app/components/BlogMarkdown";
import { blogImagePromptLimit, draftInputLimits, escapeMarkdownLabel, formatPostDateTime, postLimits, toPostSlug, toScheduleInput, type BlogPost } from "@/lib/blog-post";
import { generateDraft, savePost } from "../../actions";
import { buttonClass, inputClass, labelClass, primaryClass } from "../../controls";
import ImageUpload from "../../ImageUpload";
import { uploadMedia } from "../../upload-media";
import { generateArticleImage } from "../image-actions";
import RichArticleEditor from "./RichArticleEditor";

const draftCostFormat = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: 4, maximumFractionDigits: 4,
});

const suggestedTopics = [
  "How to learn a new skill in 30 days",
  "Small habits that make busy weeks easier",
  "How to plan a weekend trip on a budget",
  "A beginner’s guide to starting a creative hobby",
  "How to spend less time on your phone",
  "How to make weeknight meal planning simpler",
  "How to get a stalled personal project moving again",
];

const editorViews = { visual: "Visual", markdown: "Markdown", preview: "Preview" } as const;

function formatCost(costUsd: number) {
  return `${costUsd > 0 && costUsd < 0.0001 ? "<$0.0001" : draftCostFormat.format(costUsd)} USD`;
}

export default function PostEditor({ id, post, aiEnabled }: { id: string; post: BlogPost | null; aiEnabled: boolean }) {
  const [writingMode, setWritingMode] = useState<"manual" | "ai">("manual");
  const [draftTopic, setDraftTopic] = useState("");
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [schedule, setSchedule] = useState(toScheduleInput(post?.scheduled_at ?? null));
  const [editorView, setEditorView] = useState<keyof typeof editorViews>("visual");
  const [imageAlt, setImageAlt] = useState("");
  const [imagePrompt, setImagePrompt] = useState("");
  const [generatedImage, setGeneratedImage] = useState<{ preview: string; description: string; costUsd?: number | null } | null>(null);
  const [imageMessage, setImageMessage] = useState<{ text: string; error?: boolean; costUsd?: number | null } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [generatingImage, startImageGeneration] = useTransition();
  const [savingImage, startImageSave] = useTransition();
  const [draftMessage, setDraftMessage] = useState<{ text: string; error?: boolean; costUsd?: number | null } | null>(null);
  const [generating, startGeneration] = useTransition();
  const [saveState, submitPost, saving] = useActionState(savePost.bind(null, id, post?.updated_at ?? null), {});
  const titleInput = useRef<HTMLInputElement>(null);
  const busy = saving || generating || uploading || generatingImage || savingImage;
  const preview = editorView === "preview";
  const bodyTooLong = body.length > postLimits.body;
  const imageSubject = imagePrompt.trim() || title.trim();
  const isPublished = post?.status === "published";
  const saveLabel = post?.status === "draft" || !post ? "Save draft" : "Save changes";

  useEffect(() => {
    if (writingMode === "manual" && !generating && draftMessage && !draftMessage.error) titleInput.current?.focus();
  }, [writingMode, generating, draftMessage]);

  function addArticleImage(url: string, alt = imageAlt, costUsd?: number | null) {
    const article = `${body.trimEnd()}\n\n![${escapeMarkdownLabel(alt)}](<${url}>)`.trimStart();
    if (article.length > postLimits.body) {
      setImageMessage({ text: "The article is too long to add an image. Shorten it and try again.", error: true, costUsd });
      return;
    }
    setBody(article);
    setImageAlt("");
    setImageMessage({ text: "Image added at the end of the article.", costUsd });
  }

  function generateImage() {
    if (!imageSubject || busy) return;
    setImageMessage(null);
    startImageGeneration(async () => {
      try {
        const result = await generateArticleImage(imageSubject);
        if (!result.preview) {
          setImageMessage({ text: result.error ?? "The image request failed. Try again.", error: true, costUsd: result.costUsd });
          return;
        }
        setGeneratedImage({ preview: result.preview, description: imageSubject.slice(0, 200), costUsd: result.costUsd });
      } catch {
        setImageMessage({ text: "The image request failed. Try again.", error: true });
      }
    });
  }

  function saveGeneratedImage(insert: boolean) {
    if (!generatedImage || busy) return;
    setImageMessage(null);
    startImageSave(async () => {
      try {
        const response = await fetch(generatedImage.preview);
        const file = new File([await response.blob()], "generated.webp", { type: "image/webp" });
        const url = await uploadMedia(file);
        setGeneratedImage(null);
        if (insert) addArticleImage(url, imageAlt.trim() || generatedImage.description, generatedImage.costUsd);
        else setImageMessage({ text: "Image saved to the media library.", costUsd: generatedImage.costUsd });
      } catch (error) {
        setImageMessage({ text: error instanceof Error ? error.message : "The image could not be saved. Try again.", error: true });
      }
    });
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
        setEditorView("visual");
        setImageMessage(null);
        setWritingMode("manual");
        const text = result.uncited
          ? `Draft added to the editor. ${result.uncited} of the requested links did not appear in its citations. Review the sources before publishing.`
          : "Draft added to the editor. Review it before saving or publishing.";
        setDraftMessage({ text, costUsd });
      } catch {
        setDraftMessage({ text: "The draft request failed. Try again.", error: true });
      }
    });
  }

  const draftFeedback = draftMessage && (
    <div role={draftMessage.error ? "alert" : "status"} className="max-w-lg space-y-2 text-sm">
      <p className={draftMessage.error ? "text-text" : "text-accent-text"}>{draftMessage.text}</p>
      {draftMessage.costUsd === null && <p className="text-muted">Estimated generation cost unavailable.</p>}
      {typeof draftMessage.costUsd === "number" && (
        <dl className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <dt className="text-muted">Estimated generation cost</dt>
          <dd className="font-semibold tabular-nums text-text">
            {formatCost(draftMessage.costUsd)}
          </dd>
        </dl>
      )}
    </div>
  );

  return (
    <>
      <div role="group" aria-label="Post writing mode" className="mb-6 flex flex-wrap gap-2">
        <button type="button" aria-pressed={writingMode === "manual"} aria-controls="post-editor" onClick={() => setWritingMode("manual")}
          disabled={busy} className={`${buttonClass} aria-pressed:border-accent-text aria-pressed:bg-surface-soft`}>
          Write manually
        </button>
        <button type="button" aria-pressed={writingMode === "ai"} aria-controls="ai-draft" onClick={() => setWritingMode("ai")}
          disabled={busy} className={`${buttonClass} aria-pressed:border-accent-text aria-pressed:bg-surface-soft`}>
          <SparklesIcon aria-hidden="true" className="size-4" /> Generate with AI
        </button>
      </div>
      {writingMode === "manual" && draftFeedback && <div className="mb-6">{draftFeedback}</div>}

      <form id="post-editor" action={submitPost} hidden={writingMode !== "manual"}
        className={writingMode === "manual" ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]" : undefined}>
        <fieldset disabled={busy} className="min-w-0 rounded-2xl border border-border-soft bg-panel-a">
          <legend className="sr-only">Post content</legend>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3 sm:px-6">
            <span className="font-semibold">Content</span>
            <div className="flex flex-wrap gap-1" role="group" aria-label="Editor view">
              {(Object.keys(editorViews) as (keyof typeof editorViews)[]).map((view) => (
                <button key={view} type="button" aria-pressed={editorView === view} onClick={() => setEditorView(view)}
                  className={`${buttonClass} aria-pressed:bg-surface-soft`}>{editorViews[view]}</button>
              ))}
            </div>
          </div>
          <div hidden={preview} className={preview ? "hidden" : "grid gap-5 p-5 sm:p-6"}>
            <label className={labelClass}>
              Title
              <input ref={titleInput} name="title" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={postLimits.title} className={inputClass} />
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
            <div hidden={editorView !== "visual"}>
              <p className={`${labelClass} mb-1.5`}>Article</p>
              <RichArticleEditor markdown={body} onChange={setBody} disabled={busy} />
            </div>
            <label hidden={editorView !== "markdown"} className={editorView === "markdown" ? labelClass : undefined}>
              Article (Markdown)
              <textarea name="body" value={body} onChange={(event) => setBody(event.target.value)} rows={16} maxLength={postLimits.body} className={`${inputClass} font-mono text-sm leading-relaxed`} />
            </label>
            {bodyTooLong && <p role="alert" className="text-sm text-text">Shorten the article to {postLimits.body.toLocaleString("en-US")} characters before saving.</p>}
            <div className="grid gap-4 border-t border-border pt-5">
              <div className="flex flex-wrap items-end gap-3">
                <label className={`${labelClass} min-w-48 grow`}>
                  Image description (alt text)
                  <input value={imageAlt} onChange={(event) => setImageAlt(event.target.value)} maxLength={200} className={inputClass} />
                </label>
                <ImageUpload label="Add image" onUpload={addArticleImage} onPendingChange={setUploading} />
              </div>
              {aiEnabled && (
                <div className="grid gap-2">
                  <label className={labelClass}>
                    AI image prompt
                    <textarea value={imagePrompt} onChange={(event) => setImagePrompt(event.target.value)} rows={2} maxLength={blogImagePromptLimit}
                      placeholder="Describe an image or infographic, or leave blank to use the post title" className={inputClass} />
                  </label>
                  <button type="button" disabled={!imageSubject} onClick={generateImage} className={`${buttonClass} justify-self-start`}>
                    <SparklesIcon aria-hidden="true" className="size-4" /> {generatingImage ? "Generating image…" : "Generate image"}
                  </button>
                </div>
              )}
              {generatedImage && (
                <section aria-label="Generated image preview" className="grid justify-items-start gap-3 rounded-lg border border-border-soft p-3">
                  <Image unoptimized src={generatedImage.preview} alt={imageAlt.trim() || generatedImage.description}
                    width={1536} height={1024} className="h-auto w-full max-w-md rounded-md" />
                  {generatedImage.costUsd === null && <p className="text-sm text-muted">Estimated image cost unavailable.</p>}
                  {typeof generatedImage.costUsd === "number" && <p className="text-sm text-muted">Estimated image cost <span className="font-semibold tabular-nums text-text">{formatCost(generatedImage.costUsd)}</span></p>}
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={primaryClass} disabled={bodyTooLong} onClick={() => saveGeneratedImage(true)}>
                      {savingImage ? "Saving…" : "Save and insert"}
                    </button>
                    <button type="button" className={buttonClass} onClick={() => saveGeneratedImage(false)}>Save to media</button>
                    <button type="button" className={buttonClass} onClick={() => {
                      setGeneratedImage(null);
                      setImageMessage(null);
                    }}>Discard</button>
                  </div>
                </section>
              )}
              {imageMessage && (
                <div role={imageMessage.error ? "alert" : "status"} className="space-y-1 text-sm text-muted">
                  <p>{imageMessage.text}</p>
                  {imageMessage.costUsd === null && <p>Estimated image cost unavailable.</p>}
                  {typeof imageMessage.costUsd === "number" && <p>Estimated image cost <span className="font-semibold tabular-nums text-text">{formatCost(imageMessage.costUsd)}</span></p>}
                </div>
              )}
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

        <fieldset disabled={busy} className="min-w-0 rounded-2xl border border-border-soft bg-panel-a p-5">
          <legend className="sr-only">Publishing controls</legend>
          <h2 className="text-lg font-semibold">Publishing</h2>
          {post?.scheduled_at && <p className="mt-2 text-sm text-muted">Scheduled for {formatPostDateTime(post.scheduled_at)} PHT.</p>}
          {isPublished && <Link href={`/blog/${post.slug}`} className="mt-2 inline-block text-sm font-medium text-accent-text hover:underline">View published post</Link>}
          <div className="mt-4 grid gap-2.5">
            <button name="intent" value="save" disabled={!title.trim() || bodyTooLong} className={isPublished ? primaryClass : buttonClass}>{saving ? "Saving…" : saveLabel}</button>
            {!isPublished && (
              <>
                <button name="intent" value="publish" disabled={!title.trim() || bodyTooLong} className={primaryClass}>Publish now</button>
                <div className="mt-2 grid gap-2.5 border-t border-border pt-4">
                  <label className={labelClass}>
                    Publish time (PHT)
                    <input name="schedule" type="datetime-local" value={schedule} onChange={(event) => setSchedule(event.target.value)} className={`${inputClass} text-sm [color-scheme:var(--control-color-scheme)]`} />
                  </label>
                  <button name="intent" value="schedule" disabled={!title.trim() || !schedule || bodyTooLong} className={buttonClass}>{post?.scheduled_at ? "Reschedule" : "Schedule post"}</button>
                </div>
              </>
            )}
            {(isPublished || post?.status === "scheduled") && (
              <button name="intent" value="draft" disabled={!title.trim() || bodyTooLong} className={buttonClass}>{isPublished ? "Unpublish" : "Cancel schedule"}</button>
            )}
          </div>
          {saveState.error && <p role="alert" className="mt-4 text-sm font-medium text-text">{saveState.error}</p>}
        </fieldset>
      </form>

      <section id="ai-draft" aria-labelledby="draft-heading" hidden={writingMode !== "ai"}
        className="max-w-3xl rounded-2xl border border-border-soft bg-panel-a p-5 sm:p-6">
        <h2 id="draft-heading" className="text-lg font-semibold">AI draft</h2>
        {aiEnabled ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              draftFromNotes(new FormData(event.currentTarget));
            }}
            className="mt-4"
          >
            <fieldset disabled={busy} className="grid min-w-0 gap-3.5">
              <legend className="sr-only">AI draft inputs</legend>
              <label className={labelClass}>
                Topic
                <input name="topic" value={draftTopic} onChange={(event) => setDraftTopic(event.target.value)}
                  required maxLength={draftInputLimits.topic} placeholder="What would you like to write about?" className={inputClass} />
              </label>
              <label className={labelClass}>
                Suggested topics
                <select value={suggestedTopics.includes(draftTopic) ? draftTopic : ""}
                  onChange={(event) => setDraftTopic(event.target.value)} className={inputClass}>
                  <option value="" disabled>Choose a suggestion</option>
                  {suggestedTopics.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
                </select>
              </label>
              <label className={labelClass}>
                Reference websites (optional)
                <textarea name="sources" rows={3} maxLength={draftInputLimits.sources * (draftInputLimits.sourceUrl + 2)} placeholder="https://example.com/article" className={inputClass} />
                <span className="font-normal text-muted">Up to {draftInputLimits.sources} public links, one per line.</span>
              </label>
              <label className={labelClass}>
                Notes (optional)
                <textarea name="notes" rows={4} maxLength={draftInputLimits.notes} placeholder="Details, examples, or lessons to include" className={inputClass} />
              </label>
              {(title || excerpt || body) && <p className="text-sm text-muted">Generating replaces the title, excerpt, and article in the editor.</p>}
              <button type="submit" className={`${primaryClass} justify-self-start`}>{generating ? "Generating…" : "Generate draft"}</button>
            </fieldset>
          </form>
        ) : <p className="mt-3 text-sm text-muted">Set OPENAI_API_KEY on the server to enable draft generation.</p>}
        {writingMode === "ai" && draftFeedback && <div className="mt-4">{draftFeedback}</div>}
      </section>
    </>
  );
}
