"use client";

import Image from "@tiptap/extension-image";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useState } from "react";
import { escapeMarkdownLabel } from "@/lib/blog-post";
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

const toolClass = "min-h-9 rounded-md px-2.5 py-1 text-sm font-medium text-text hover:bg-surface-soft aria-pressed:bg-surface-soft aria-pressed:text-accent-text";

export default function RichArticleEditor({ markdown, onChange, disabled }: {
  markdown: string;
  onChange: (markdown: string) => void;
  disabled: boolean;
}) {
  const [link, setLink] = useState<string | null>(null);
  const editor = useEditor({
    extensions,
    content: markdown,
    contentType: "markdown",
    immediatelyRender: false,
    editable: !disabled,
    editorProps: {
      attributes: {
        class: "blog-markdown min-h-64 px-4 py-3 outline-none",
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
    selector: ({ editor }) => editor && {
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      heading: editor.isActive("heading", { level: 2 }),
      subheading: editor.isActive("heading", { level: 3 }),
      bullets: editor.isActive("bulletList"),
      numbered: editor.isActive("orderedList"),
      quote: editor.isActive("blockquote"),
      code: editor.isActive("codeBlock"),
      link: editor.isActive("link"),
    },
  });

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

  if (!editor) return <div className="min-h-64 rounded-lg border border-border-soft bg-bg" />;

  const tools = [
    { label: "Bold", active: active?.bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: "Italic", active: active?.italic, run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Heading", active: active?.heading, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "Subheading", active: active?.subheading, run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { label: "Bullets", active: active?.bullets, run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Numbered list", active: active?.numbered, run: () => editor.chain().focus().toggleOrderedList().run() },
    { label: "Quote", active: active?.quote, run: () => editor.chain().focus().toggleBlockquote().run() },
    { label: "Code block", active: active?.code, run: () => editor.chain().focus().toggleCodeBlock().run() },
    { label: "Link", active: active?.link, run: () => setLink(editor.getAttributes("link").href ?? "") },
  ];

  return (
    <div className="rounded-lg border border-border-soft bg-bg focus-within:border-accent-text">
      <div role="group" aria-label="Article formatting" className="flex flex-wrap gap-1 border-b border-border p-2">
        {tools.map(({ label, active, run }) => (
          <button key={label} type="button" aria-pressed={Boolean(active)} disabled={disabled} onMouseDown={(event) => event.preventDefault()}
            onClick={run} className={toolClass}>{label}</button>
        ))}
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
