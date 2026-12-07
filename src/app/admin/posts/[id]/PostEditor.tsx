"use client";

import Image from "next/image";
import Link from "next/link";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import BlogMarkdown from "@/app/components/BlogMarkdown";
import { blogImageAltLimit, draftInputLimits, formatBlogCost, formatPostDateTime, postLimits, readScheduleInput, toPostSlug, toScheduleInput, type BlogDraftReview, type BlogImagePlacement, type BlogPost } from "@/lib/blog-post";
import { generateDraft, savePost } from "../../actions";
import { buttonClass, inputClass, labelClass, primaryClass } from "../../controls";
import ImageUpload from "../../ImageUpload";
import { getArticleBlocks, insertArticleImage } from "./article-image-placement";
import PostImageGenerator from "./PostImageGenerator";
import RichArticleEditor from "./RichArticleEditor";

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
const aiDisclosure = "AI assisted with drafting this article.";

export default function PostEditor({ id, post, aiEnabled }: { id: string; post: BlogPost | null; aiEnabled: boolean }) {
  const [writingMode, setWritingMode] = useState<"manual" | "ai">("manual");
  const [draftTopic, setDraftTopic] = useState("");
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [bannerUrl, setBannerUrl] = useState(post?.banner_url ?? "");
  const [bannerAlt, setBannerAlt] = useState(post?.banner_alt ?? "");
  const savedSchedule = toScheduleInput(post?.scheduled_at ?? post?.published_at ?? null);
  const [scheduleDate, setScheduleDate] = useState(savedSchedule.slice(0, 10));
  const [scheduleTime, setScheduleTime] = useState(savedSchedule.slice(11));
  const [editorView, setEditorView] = useState<keyof typeof editorViews>("visual");
  const [imageAlt, setImageAlt] = useState("");
  const [imageLocation, setImageLocation] = useState("auto");
  const [imageMessage, setImageMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [workingImage, setWorkingImage] = useState(false);
  const [draftMessage, setDraftMessage] = useState<{ text: string; error?: boolean; costUsd?: number | null } | null>(null);
  const [draftReview, setDraftReview] = useState<BlogDraftReview | null>(null);
  const [generating, startGeneration] = useTransition();
  const [saveState, submitPost, saving] = useActionState(savePost.bind(null, id, post?.updated_at ?? null), {});
  const titleInput = useRef<HTMLInputElement>(null);
  const imageTools = useRef<HTMLDivElement>(null);
  const busy = saving || generating || uploading || workingImage;
  const preview = editorView === "preview";
  const bodyTooLong = body.length > postLimits.body;
  const isPublished = post?.status === "published";
  const schedule = scheduleDate && scheduleTime ? `${scheduleDate}T${scheduleTime}` : "";
  const selectedSchedule = readScheduleInput(schedule);
  const saveLabel = post?.status === "draft" || !post ? "Save draft" : "Save changes";
  const articleBlocks = useMemo(() => getArticleBlocks(body), [body]);
  const disclosureAdded = body.includes(aiDisclosure);
  const articleWithDisclosure = `${body.trimEnd()}\n\n*${aiDisclosure}*`;

  useEffect(() => {
    if (writingMode === "manual" && !generating && draftMessage && !draftMessage.error) titleInput.current?.focus();
  }, [writingMode, generating, draftMessage]);

  function updateBody(markdown: string) {
    setBody(markdown);
    setImageLocation("auto");
  }

  function openImageTools() {
    imageTools.current?.scrollIntoView({ block: "start" });
    imageTools.current?.querySelector<HTMLElement>("select, input")?.focus({ preventScroll: true });
  }

  function addArticleImage(url: string, alt = imageAlt) {
    const article = insertArticleImage(articleBlocks, imageLocation, url, alt);
    if (article.length > postLimits.body) {
      setImageMessage({ text: "The image is saved in Media. Shorten the article before inserting it.", error: true });
      return;
    }
    updateBody(article);
    setImageAlt("");
    setImageMessage({ text: "Image added to the article." });
  }

  function useGeneratedImage(url: string, placement: BlogImagePlacement, description: string) {
    if (placement === "banner") {
      setBannerUrl(url);
      setBannerAlt(bannerAlt.trim() || description);
      setImageMessage({ text: "Post banner selected." });
    } else {
      addArticleImage(url, imageAlt.trim() || description);
    }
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
        updateBody(result.draft.body);
        setDraftReview(result.review);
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
            {formatBlogCost(draftMessage.costUsd)}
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
      {writingMode === "manual" && (
        <a href="#publishing" className="mb-4 inline-flex min-h-11 items-center text-sm font-semibold text-accent-text underline-offset-4 hover:underline lg:hidden">
          Jump to publishing
        </a>
      )}

      <form id="post-editor" action={submitPost} hidden={writingMode !== "manual"}
        className={writingMode === "manual" ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]" : undefined}>
        <fieldset disabled={busy} className="min-w-0 rounded-[6px] border border-border-soft bg-panel-a">
          <legend className="sr-only">Post content</legend>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
            <span className="font-semibold">Content</span>
            <div className="flex flex-wrap gap-1" role="group" aria-label="Editor view">
              {(Object.keys(editorViews) as (keyof typeof editorViews)[]).map((view) => (
                <button key={view} type="button" aria-pressed={editorView === view} onClick={() => setEditorView(view)}
                  className={`${buttonClass} max-sm:px-2.5 aria-pressed:bg-surface-soft`}>{editorViews[view]}</button>
              ))}
            </div>
          </div>
          <div hidden={preview} className={preview ? "hidden" : "grid min-w-0 gap-5 p-4 sm:p-6"}>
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
              Teaser
              <textarea name="excerpt" value={excerpt} onChange={(event) => setExcerpt(event.target.value)} rows={3} maxLength={postLimits.excerpt} className={inputClass} />
              <span className="font-normal text-muted">Shown with the thumbnail in the blog list.</span>
            </label>
            <section aria-labelledby="post-banner-heading" className="grid gap-3 rounded-[6px] border border-border-soft p-3 sm:p-4">
              <h3 id="post-banner-heading" className="font-semibold">Post banner</h3>
              <input type="hidden" name="bannerUrl" value={bannerUrl} />
              {bannerUrl ? (
                <Image unoptimized src={bannerUrl} alt={bannerAlt} width={1536} height={864}
                  className="aspect-video w-full rounded-[5px] border border-border-soft object-cover" />
              ) : <p className="text-sm text-muted">Add a banner before publishing or scheduling.</p>}
              <label className={labelClass}>
                Banner description (alt text)
                <input name="bannerAlt" value={bannerAlt} onChange={(event) => setBannerAlt(event.target.value)} maxLength={blogImageAltLimit} className={inputClass} />
              </label>
              <div className="flex flex-wrap gap-2">
                <ImageUpload label={bannerUrl ? "Replace banner" : "Upload banner"} onUpload={setBannerUrl} onPendingChange={setUploading} />
                {bannerUrl && <button type="button" className={buttonClass} onClick={() => {
                  setBannerUrl("");
                  setBannerAlt("");
                }}>Remove banner</button>}
              </div>
            </section>
            <div hidden={editorView !== "visual"}>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className={labelClass}>Article</p>
                {articleBlocks.blocks.some((block) => block.hasImage) && <p className="text-xs text-muted">Select an image to move it or edit its alt text.</p>}
              </div>
              <RichArticleEditor markdown={body} onChange={updateBody} onImageTools={openImageTools} disabled={busy} />
            </div>
            <label hidden={editorView !== "markdown"} className={editorView === "markdown" ? labelClass : undefined}>
              Article (Markdown)
              <textarea name="body" value={body} onChange={(event) => updateBody(event.target.value)} rows={16} maxLength={postLimits.body} className={`${inputClass} font-mono text-sm leading-relaxed`} />
            </label>
            {bodyTooLong && <p role="alert" className="text-sm text-danger">Shorten the article to {postLimits.body.toLocaleString("en-US")} characters before saving.</p>}
            <div ref={imageTools} className="grid scroll-mt-4 gap-4 border-t border-border pt-5">
              {articleBlocks.blocks.length > 0 && (
                <label className={`${labelClass} min-w-0`}>
                  Article image location
                  <select value={imageLocation} onChange={(event) => setImageLocation(event.target.value)} className={inputClass}>
                    <option value="auto">Automatically place between paragraphs</option>
                    <option value="start">Beginning of article</option>
                    {articleBlocks.blocks.map(({ end, label }) => <option key={end} value={end}>After {label}</option>)}
                  </select>
                  <span className="font-normal text-muted">Applies to uploaded and generated article images.</span>
                </label>
              )}
              <div className="flex flex-wrap items-end gap-3">
                <label className={`${labelClass} min-w-48 grow`}>
                  Image description (alt text)
                  <input value={imageAlt} onChange={(event) => setImageAlt(event.target.value)} maxLength={blogImageAltLimit} className={inputClass} />
                </label>
                <ImageUpload label="Add image" onUpload={addArticleImage} onPendingChange={setUploading} />
              </div>
              {aiEnabled && (
                <PostImageGenerator title={title} disabled={busy} articleTooLong={bodyTooLong}
                  onPendingChange={setWorkingImage} onUse={useGeneratedImage} />
              )}
              {imageMessage && (
                <p role={imageMessage.error ? "alert" : "status"} className="text-sm text-muted">{imageMessage.text}</p>
              )}
            </div>
          </div>
          {preview && (
            <article className="min-h-64 p-5 [overflow-wrap:anywhere] sm:p-6">
              <h2 className="text-[22px] font-semibold tracking-[-0.01em]">{title || "Untitled post"}</h2>
              {excerpt && <p className="mt-3 text-lg text-muted">{excerpt}</p>}
            {bannerUrl && <Image unoptimized src={bannerUrl} alt={bannerAlt} width={1536} height={864}
              className="mt-5 aspect-video w-full rounded-[6px] border border-border-soft object-cover" />}
              {body ? <div className="mt-6"><BlogMarkdown body={body} /></div> : <p className="mt-6 text-muted">Write an article to preview it here.</p>}
            </article>
          )}
        </fieldset>

        <fieldset disabled={busy} className="min-w-0 rounded-[6px] border border-border-soft bg-panel-a p-4 sm:p-5">
          <legend className="sr-only">Publishing controls</legend>
          <h2 id="publishing" tabIndex={-1} className="scroll-mt-4 text-lg font-semibold">Publishing</h2>
          {post?.scheduled_at && <p className="mt-2 text-sm text-muted">Scheduled for {formatPostDateTime(post.scheduled_at)} PHT.</p>}
          {isPublished && <Link href={`/blog/${post.slug}`} className="mt-2 inline-block text-sm font-medium text-accent-text hover:underline">View published post</Link>}
          {body.trim() && (
            <details open={draftReview ? true : undefined} className="mt-4 rounded-[5px] border border-border-soft px-3 py-2.5 text-sm">
              <summary className="cursor-pointer font-medium">Editorial review</summary>
              <ul className="mt-2 list-disc space-y-1.5 ps-4 text-muted">
                <li>Verify factual claims and citations against reliable sources.</li>
                <li>Add useful analysis or relevant firsthand experience and represent the author’s role accurately.</li>
                <li>Check that the title, teaser, and image descriptions accurately reflect the content.</li>
              </ul>
              {draftReview && (
                <div className="mt-3 space-y-2 border-t border-border-soft pt-3 text-muted">
                  {!draftReview.usedReferences && <p>No reference websites were used for this draft.</p>}
                  {draftReview.linksNeedReview && <p>Check links added by the model and claims with unmatched citations.</p>}
                  {draftReview.notes.length > 0 && (
                    <>
                      <p className="font-medium text-text">Checks suggested for this draft</p>
                      <ul className="list-disc space-y-1 ps-4">
                        {draftReview.notes.map((note) => <li key={note}>{note}</li>)}
                      </ul>
                    </>
                  )}
                </div>
              )}
              <div className="mt-3 space-y-2 text-muted">
                {disclosureAdded ? <p role="status" className="text-accent-text">AI disclosure is in the article.</p> : (
                  <>
                    <p>If AI helped write this article, disclose it when that context is useful to readers.</p>
                    <button type="button" className={buttonClass} disabled={articleWithDisclosure.length > postLimits.body}
                      onClick={() => updateBody(articleWithDisclosure)}>Add AI disclosure</button>
                  </>
                )}
              </div>
            </details>
          )}
          <div className="mt-4 grid gap-2.5">
            <button name="intent" value="save" data-shortcut-save="" disabled={!title.trim() || bodyTooLong} className={isPublished ? primaryClass : buttonClass}>{saving ? "Saving…" : saveLabel}</button>
            {!isPublished && (
              <button name="intent" value="publish" disabled={!title.trim() || bodyTooLong} className={primaryClass}>Publish now</button>
            )}
            <div className="mt-2 grid gap-2.5 border-t border-border pt-4">
              <fieldset aria-describedby="publication-date-help" className="grid min-w-0 gap-2.5">
                <legend className="mb-2 text-sm font-semibold">Publication date and time (PHT)</legend>
                <p id="publication-date-help" className="text-sm text-muted">
                  {isPublished
                    ? "Choose a past date and time to update the date shown on the blog."
                    : "A future time schedules the post. A past time publishes it now with the date you chose."}
                </p>
                <div className="grid min-w-0 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                  <label className={`${labelClass} min-w-0`}>
                    Date
                    <input type="date" value={scheduleDate} onChange={(event) => setScheduleDate(event.target.value)}
                      className={`${inputClass} min-h-11 max-w-full [color-scheme:var(--control-color-scheme)]`} />
                  </label>
                  <label className={`${labelClass} min-w-0`}>
                    Time
                    <input type="time" value={scheduleTime} onChange={(event) => setScheduleTime(event.target.value)}
                      className={`${inputClass} min-h-11 max-w-full [color-scheme:var(--control-color-scheme)]`} />
                  </label>
                </div>
                <input type="hidden" name="schedule" value={schedule} />
                {selectedSchedule && (
                  <p className="text-sm text-muted">
                    <time dateTime={selectedSchedule.toISOString()}>{formatPostDateTime(selectedSchedule.toISOString())} PHT</time>
                  </p>
                )}
              </fieldset>
              <button name="intent" value="schedule"
                disabled={!title.trim() || !selectedSchedule || bodyTooLong || (isPublished && schedule === savedSchedule)} className={buttonClass}>
                {isPublished ? "Update publication date" : "Apply publication date"}
              </button>
            </div>
            {(isPublished || post?.status === "scheduled") && (
              <button name="intent" value="draft" disabled={!title.trim() || bodyTooLong} className={buttonClass}>{isPublished ? "Unpublish" : "Cancel schedule"}</button>
            )}
          </div>
          {saveState.error && <p role="alert" className="mt-4 text-sm font-medium text-danger">{saveState.error}</p>}
        </fieldset>
      </form>

      <section id="ai-draft" aria-labelledby="draft-heading" hidden={writingMode !== "ai"}
        className="max-w-3xl rounded-[6px] border border-border-soft bg-panel-a p-5 sm:p-6">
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
                <span className="font-normal text-muted">Add up to {draftInputLimits.sources} reliable public sources, one link per line.</span>
              </label>
              <label className={labelClass}>
                Notes (optional)
                <textarea name="notes" rows={4} maxLength={draftInputLimits.notes} placeholder="Who it’s for, what you tried, or original examples and lessons" className={inputClass} />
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
