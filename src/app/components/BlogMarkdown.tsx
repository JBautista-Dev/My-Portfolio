import type { ComponentPropsWithoutRef, ReactElement } from "react";
import Markdown, { type Components, type ExtraProps } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import { createSlugger } from "@/lib/blog-headings";
import CopyCodeButton from "./CopyCodeButton";

type HastNode = { type: string; value?: string; children?: HastNode[] };

function hastText(node: HastNode | undefined): string {
  if (!node) return "";
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(hastText).join("");
}

function CodeBlock({ children }: ComponentPropsWithoutRef<"pre"> & ExtraProps) {
  const code = children as ReactElement<{ className?: string }> | undefined;
  const language = /language-([\w-]+)/.exec(code?.props?.className ?? "")?.[1] ?? "text";
  return (
    <figure className="code-block not-prose">
      <figcaption className="flex items-center gap-3 border-b border-border py-1.5 pr-1.5 pl-4 font-mono text-xs text-dim">
        <span className="flex-1">{language}</span>
        <CopyCodeButton />
      </figcaption>
      <pre>{children}</pre>
    </figure>
  );
}

export default function BlogMarkdown({ body }: { body: string }) {
  // Same slugger as getToc() in src/lib/blog-headings.ts, applied in order.
  const slug = createSlugger();
  const heading = (Tag: "h1" | "h2" | "h3" | "h4" | "h5" | "h6") =>
    function Heading({ node, children }: ComponentPropsWithoutRef<"h2"> & ExtraProps) {
      const id = slug(hastText(node as HastNode));
      return (
        <Tag id={id}>
          {children}
          {(Tag === "h2" || Tag === "h3") && (
            <a href={`#${id}`} className="heading-anchor" aria-label="Link to this section">#</a>
          )}
        </Tag>
      );
    };
  const components: Components = {
    h1: heading("h1"), h2: heading("h2"), h3: heading("h3"),
    h4: heading("h4"), h5: heading("h5"), h6: heading("h6"),
    pre: CodeBlock,
  };

  return (
    <div className="blog-markdown">
      <Markdown skipHtml rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true }]]} components={components}>
        {body}
      </Markdown>
    </div>
  );
}
