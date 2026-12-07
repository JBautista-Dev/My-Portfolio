"use client";

import {
  ArrowDownIcon, ArrowUpIcon, ArrowUturnLeftIcon, ArrowUturnRightIcon, BoldIcon, ChatBubbleBottomCenterTextIcon,
  CodeBracketIcon, H2Icon, H3Icon, ItalicIcon, LinkIcon, ListBulletIcon, NumberedListIcon, PhotoIcon, TrashIcon,
} from "@heroicons/react/24/outline";
import Image from "@tiptap/extension-image";
import { Markdown } from "@tiptap/markdown";
import { closeHistory } from "@tiptap/pm/history";
import { NodeSelection } from "@tiptap/pm/state";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useState } from "react";
import { blogImageAltLimit, escapeMarkdownLabel } from "@/lib/blog-post";
import { isSiteLink } from "@/lib/site-editor";
import { inputClass } from "../../controls";

const extensions = [
  StarterKit.configure({ link: { openOnClick: false, autolink: false }, strike: false, underline: false }),
  Markdown.configure({ markedOptions: { gfm: false } }),
  Image.extend({
    renderMarkdown: ({ attrs }) => {
      const src = String(attrs?.src ?? "").replace(/[<>\n\r\\]/g, (character) => encodeURIComponent(character));
      const alt = escapeMarkdownLabel(String(attrs?.alt ?? ""));
      const title = String(attrs?.title ?? "").replace(/["\\]/g, "\\$&");
      return `![${alt}](<${src}>${title ? ` "${title}"` : ""})`;
    },
  }).configure({ inline: true }),
];

const toolClass = "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[4px] px-2.5 py-1 text-sm font-medium text-text hover:bg-surface-soft focus-visible:outline-2 focus-visible:outline-accent-text aria-pressed:bg-surface-soft aria-pressed:text-accent-text disabled:opacity-45";

type FormattingTool = {
  label: string;
  icon: typeof BoldIcon;
  pressed?: boolean;
  unavailable?: boolean;
  run: () => void;
};

export default function RichArticleEditor({ markdown, onChange, onImageTools, disabled }: {
  markdown: string;
  onChange: (markdown: string) => void;
  onImageTools: () => void;
  disabled: boolean;
}) {
  const [link, setLink] = useState<string | null>(null);
  const [imageDescription, setImageDescription] = useState<{ position: number; text: string } | null>(null);
  const editor = useEditor({
    extensions,
    content: markdown,
    contentType: "markdown",
    immediatelyRender: false,
    editable: !disabled,
    editorProps: {
      attributes: {
        class: "blog-markdown min-h-64 px-4 py-3 outline-none [&_img]:cursor-grab [&_img.ProseMirror-selectednode]:outline-2 [&_img.ProseMirror-selectednode]:outline-accent-text",
        role: "textbox",
        "aria-label": "Article content",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
  });

  useEffect(() => {
    if (editor && editor.getMarkdown() !== markdown) {
      editor.commands.setContent(markdown, { contentType: "markdown", emitUpdate: false });
    }
  }, [editor, markdown]);

  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);

  const active = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor) return null;
      const { selection, doc } = editor.state;
      const selectedImage = selection instanceof NodeSelection && selection.node.type.name === "image" ? selection : null;
      const imageBlock = selectedImage && selection.$from.depth === 1 && selection.$from.parent.type.name === "paragraph" &&
        selection.$from.parent.childCount === 1 ? {
          from: selection.$from.before(1), to: selection.$from.after(1), index: selection.$from.index(0),
        } : null;
      return {
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        heading: editor.isActive("heading", { level: 2 }),
        subheading: editor.isActive("heading", { level: 3 }),
        bullets: editor.isActive("bulletList"),
        numbered: editor.isActive("orderedList"),
        quote: editor.isActive("blockquote"),
        code: editor.isActive("codeBlock"),
        link: editor.isActive("link"),
        undo: editor.can().undo(),
        redo: editor.can().redo(),
        image: selectedImage && { position: selectedImage.from, alt: String(selectedImage.node.attrs.alt ?? "") },
        imageBlock,
        previousBlockSize: imageBlock ? doc.maybeChild(imageBlock.index - 1)?.nodeSize : undefined,
        nextBlockSize: imageBlock ? doc.maybeChild(imageBlock.index + 1)?.nodeSize : undefined,
      };
    },
  });

  function moveImage(destination: number) {
    if (!editor) return;
    const { doc, selection, tr } = editor.state;
    if (!(selection instanceof NodeSelection) || selection.node.type.name !== "image") return;
    const block = active?.imageBlock;
    const from = block?.from ?? selection.from;
    const to = block?.to ?? selection.to;
    if (destination === from || destination === to) return;

    const paragraph = block ? doc.child(block.index) : editor.schema.nodes.paragraph.create(null, selection.node);
    tr.delete(from, to);
    const position = tr.mapping.map(destination);
    tr.insert(position, paragraph);
    editor.view.dispatch(closeHistory(tr).setSelection(NodeSelection.create(tr.doc, position + 1)).scrollIntoView());
    editor.commands.focus();
    setImageDescription(null);
  }

  function saveImageDescription() {
    if (!editor || !imageDescription || active?.image?.position !== imageDescription.position) return;
    const { selection, tr } = editor.state;
    if (!(selection instanceof NodeSelection) || selection.node.type.name !== "image") return;

    tr.setNodeMarkup(selection.from, undefined, { ...selection.node.attrs, alt: imageDescription.text.trim() });
    editor.view.dispatch(closeHistory(tr).setSelection(NodeSelection.create(tr.doc, selection.from)));
    editor.commands.focus();
    setImageDescription(null);
  }

  function removeImage() {
    if (!editor || !active?.image) return;
    const chain = editor.chain().focus().command(({ tr }) => { closeHistory(tr); return true; });
    if (active.imageBlock && editor.state.doc.childCount > 1) chain.deleteRange(active.imageBlock).run();
    else chain.deleteSelection().run();
    setImageDescription(null);
  }

  function applyLink() {
    if (!editor || link === null) return;
    const href = link.trim();
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!href) chain.unsetLink().run();
    else if (editor.state.selection.empty && !editor.isActive("link")) {
      chain.insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
    } else chain.setLink({ href }).run();
    setLink(null);
  }

  if (!editor) return <div className="min-h-64 rounded-[5px] border border-border-soft bg-bg" />;

  const groups: { label: string; tools: FormattingTool[] }[] = [
    { label: "History", tools: [
      { label: "Undo", icon: ArrowUturnLeftIcon, unavailable: !active?.undo, run: () => editor.chain().focus().undo().run() },
      { label: "Redo", icon: ArrowUturnRightIcon, unavailable: !active?.redo, run: () => editor.chain().focus().redo().run() },
    ] },
    { label: "Text", tools: [
      { label: "Bold", icon: BoldIcon, pressed: active?.bold, run: () => editor.chain().focus().toggleBold().run() },
      { label: "Italic", icon: ItalicIcon, pressed: active?.italic, run: () => editor.chain().focus().toggleItalic().run() },
      { label: "Heading", icon: H2Icon, pressed: active?.heading, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
      { label: "Subheading", icon: H3Icon, pressed: active?.subheading, run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    ] },
    { label: "Paragraph", tools: [
      { label: "Bullets", icon: ListBulletIcon, pressed: active?.bullets, run: () => editor.chain().focus().toggleBulletList().run() },
      { label: "Numbered list", icon: NumberedListIcon, pressed: active?.numbered, run: () => editor.chain().focus().toggleOrderedList().run() },
      { label: "Quote", icon: ChatBubbleBottomCenterTextIcon, pressed: active?.quote, run: () => editor.chain().focus().toggleBlockquote().run() },
      { label: "Code block", icon: CodeBracketIcon, pressed: active?.code, run: () => editor.chain().focus().toggleCodeBlock().run() },
    ] },
    { label: "Insert", tools: [
      { label: "Link", icon: LinkIcon, pressed: active?.link, run: () => setLink(editor.getAttributes("link").href ?? "") },
      { label: "Image tools", icon: PhotoIcon, run: onImageTools },
    ] },
  ];
  const { doc } = editor.state;
  const image = active?.image;
  const imageBlock = active?.imageBlock;
  const imageLocations: { position: number; label: string }[] = [];
  if (image) {
    if (imageBlock?.from !== 0) imageLocations.push({ position: 0, label: "Beginning of article" });
    doc.forEach((block, offset) => {
      const position = offset + block.nodeSize;
      if (position === imageBlock?.from || position === imageBlock?.to) return;
      if (position === doc.content.size) imageLocations.push({ position, label: "End of article" });
      else {
        const text = block.textContent.replace(/\s+/g, " ").trim();
        if (text) imageLocations.push({ position, label: `After ${text.length > 55 ? `${text.slice(0, 52)}…` : text}` });
      }
    });
  }

  return (
    <div className="rounded-[5px] border border-border-soft bg-bg focus-within:border-accent-text">
      <div className="sticky top-0 z-10 rounded-t-[5px] border-b border-border bg-panel-a">
        <div role="group" aria-label="Article formatting" className="flex flex-wrap items-center gap-x-1 gap-y-1 p-1.5">
          {groups.map(({ label, tools }) => (
            <div key={label} role="group" aria-label={label} className="flex items-center gap-0.5 border-e border-border pe-1 last:border-e-0">
              {tools.map(({ label, icon: Icon, pressed, unavailable, run }) => (
                <button key={label} type="button" title={label} aria-label={label} aria-pressed={pressed} disabled={disabled || unavailable}
                  onMouseDown={(event) => event.preventDefault()} onClick={run} className={toolClass}>
                  <Icon aria-hidden="true" className="size-[1.125rem]" />
                  {label === "Image tools" && <span>Image</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
        {image && (
          <div role="group" aria-label="Selected image" className="flex flex-wrap items-center gap-1 border-t border-border px-2 py-1.5">
            {imageBlock && (
              <>
                <button type="button" title="Move image up" aria-label="Move image up" disabled={disabled || !active.previousBlockSize}
                  onMouseDown={(event) => event.preventDefault()} onClick={() => moveImage(imageBlock.from - (active.previousBlockSize ?? 0))} className={toolClass}>
                  <ArrowUpIcon aria-hidden="true" className="size-4" /><span>Move image up</span>
                </button>
                <button type="button" title="Move image down" aria-label="Move image down" disabled={disabled || !active.nextBlockSize}
                  onMouseDown={(event) => event.preventDefault()} onClick={() => moveImage(imageBlock.to + (active.nextBlockSize ?? 0))} className={toolClass}>
                  <ArrowDownIcon aria-hidden="true" className="size-4" /><span>Move image down</span>
                </button>
              </>
            )}
            {imageLocations.length > 0 && (
              <select aria-label="Move image to" value="" disabled={disabled} onChange={(event) => moveImage(Number(event.target.value))}
                className="min-h-9 min-w-0 max-w-full rounded-[4px] border border-border-soft bg-bg px-2 text-sm text-text focus-visible:outline-accent-text">
                <option value="" disabled>Move image to…</option>
                {imageLocations.map(({ position, label }) => <option key={position} value={position}>{label}</option>)}
              </select>
            )}
            <button type="button" disabled={disabled} className={toolClass} onClick={() => setImageDescription({ position: image.position, text: image.alt })}>Edit alt text</button>
            <button type="button" aria-label="Remove image" title="Remove image" disabled={disabled} className={toolClass} onClick={removeImage}>
              <TrashIcon aria-hidden="true" className="size-4" />
            </button>
          </div>
        )}
        {imageDescription && image?.position === imageDescription.position && (
          <div className="flex flex-wrap items-center gap-2 border-t border-border px-2 py-2">
            <input aria-label="Selected image alt text" value={imageDescription.text} maxLength={blogImageAltLimit}
              onChange={(event) => setImageDescription({ ...imageDescription, text: event.target.value })}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); saveImageDescription(); } }}
              className={`${inputClass} w-auto grow`} />
            <button type="button" className={toolClass} onClick={saveImageDescription}>Apply alt text</button>
            <button type="button" className={toolClass} onClick={() => setImageDescription(null)}>Cancel</button>
          </div>
        )}
      </div>
      {link !== null && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
          <input aria-label="Link URL" type="text" placeholder="https://example.com" value={link} onChange={(event) => setLink(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                if (!link.trim() || isSiteLink(link.trim())) applyLink();
              }
            }} className={`${inputClass} w-auto grow`} />
          <button type="button" className={`${toolClass} disabled:opacity-50`} disabled={Boolean(link.trim() && !isSiteLink(link.trim()))}
            onClick={applyLink}>{link.trim() ? "Apply link" : "Remove link"}</button>
          <button type="button" className={toolClass} onClick={() => setLink(null)}>Cancel</button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
