/**
 * Heading ids and the table of contents for blog articles. The TOC is read
 * from the markdown source; BlogMarkdown gives the rendered h2/h3 the same
 * ids by running the same slugger over the headings in the same order.
 */

export type TocEntry = { id: string; text: string; level: 2 | 3 };

export function createSlugger() {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = text.toLowerCase().trim()
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "section";
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count ? `${base}-${count}` : base;
  };
}

/** Plain text of an inline-markdown heading: drops code ticks, emphasis and link targets. */
export function headingText(markdown: string) {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~]/g, "")
    .replace(/\s+#+\s*$/, "")
    .trim();
}

export function getToc(body: string): TocEntry[] {
  const slug = createSlugger();
  const entries: TocEntry[] = [];
  let fenced = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) continue;
    const match = /^(#{1,6})\s+(.+)$/.exec(line);
    if (!match) continue;
    const level = match[1].length;
    const text = headingText(match[2]);
    // Every heading advances the slugger so ids match the rendered order.
    const id = slug(text);
    if (level === 2 || level === 3) entries.push({ id, text, level });
  }
  return entries;
}

export function readingMinutes(body: string) {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
