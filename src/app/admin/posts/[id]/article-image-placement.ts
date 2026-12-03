import { MarkdownManager } from "@tiptap/markdown";
import { escapeMarkdownLabel } from "@/lib/blog-post";

const markdown = new MarkdownManager({ extensions: [] });

function hasUnclosedFence(raw: string) {
  const fence = /^ {0,3}(`{3,}|~{3,})/.exec(raw)?.[1];
  return Boolean(fence && !new RegExp(`\n {0,3}${fence}${fence[0]}*[ \t]*(?:\n|$)`).test(raw));
}

export function getArticleBlocks(body: string) {
  const source = body.replace(/\r\n?/g, "\n");
  const blocks = [];
  let offset = 0;

  for (const token of markdown.instance.lexer(source, { gfm: false })) {
    // Use source offsets so inserting an image preserves the existing Markdown.
    if (!source.startsWith(token.raw, offset)) break;
    offset += token.raw.length;
    if (token.type === "space" || token.type === "def" || token.type === "html") continue;
    if (token.type === "code" && hasUnclosedFence(token.raw)) break;

    const image = "tokens" in token && token.tokens?.find((inline) => inline.type === "image");
    const label = image ? ("text" in image && image.text) || "image" : ("text" in token && token.text) || token.raw;
    const text = String(label).replace(/\s+/g, " ").trim();
    blocks.push({
      end: offset,
      type: token.type,
      hasImage: Boolean(image),
      label: text.length > 64 ? `${text.slice(0, 61)}…` : text,
    });
  }

  return { source, blocks };
}

type ArticleBlock = ReturnType<typeof getArticleBlocks>["blocks"][number];

function automaticPosition(blocks: ArticleBlock[]) {
  const imageIndexes = blocks.flatMap((block, index) => block.hasImage ? [index] : []);
  let position = blocks.at(-1)?.end ?? 0;
  let bestScore = 0;

  for (const [index, block] of blocks.entries()) {
    const next = blocks[index + 1];
    if (!next || block.hasImage || next.hasImage) continue;

    const distance = Math.min(index + 1, blocks.length - index - 1,
      ...imageIndexes.map((imageIndex) => Math.abs(imageIndex - index - 0.5)));
    // Prefer room between prose blocks so headings stay with the text that follows.
    const score = block.type === "heading" ? 0.5 : distance;
    if (score > bestScore) {
      bestScore = score;
      position = block.end;
    }
  }
  return position;
}

export function insertArticleImage({ source, blocks }: ReturnType<typeof getArticleBlocks>, location: string, url: string, alt: string) {
  const image = `![${escapeMarkdownLabel(alt)}](<${url}>)`;
  if (!source.trim()) return image;

  const position = location === "start" ? 0 : blocks.find(({ end }) => String(end) === location)?.end
    ?? automaticPosition(blocks);
  const before = source.slice(0, position);
  const after = source.slice(position);
  const beforeBreak = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
  const afterBreak = after && !after.startsWith("\n\n") ? (after.startsWith("\n") ? "\n" : "\n\n") : "";
  return `${before}${beforeBreak}${image}${afterBreak}${after}`;
}
