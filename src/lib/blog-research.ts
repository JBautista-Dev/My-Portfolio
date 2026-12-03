import "server-only";
import { MarkdownManager } from "@tiptap/markdown";
import { isIP } from "node:net";
import { draftInputLimits, escapeMarkdownLabel } from "./blog-post";

export type ResearchSource = { url?: string; title?: string };
export type DraftSection = { markdown: string; source_urls: string[] };

const draftMarkdown = new MarkdownManager({ extensions: [] }).instance;

export function hasDraftLinks(markdown: string) {
  let hasLinks = false;
  const tokens = draftMarkdown.lexer(markdown, { gfm: false });
  draftMarkdown.walkTokens(tokens, (token) => {
    if (token.type === "link" || token.type === "image") hasLinks = true;
  });
  return hasLinks;
}

function publicUrl(value: string) {
  if (value.length > draftInputLimits.sourceUrl || !/^https?:\/\//i.test(value) || !URL.canParse(value)) return null;
  const url = new URL(value);
  const host = url.hostname.replace(/\.$/, "");
  if (url.username || url.password || url.port || !host.includes(".") || isIP(host) || /\.(?:localhost|local|internal)$/.test(host)) return null;
  url.hostname = host;
  url.hash = "";
  return url;
}

export function researchDomain(url: URL) {
  return url.hostname.replace(/^www\./, "");
}

function sourceKey(url: URL) {
  return `${researchDomain(url)}${url.pathname.replace(/\/$/, "")}${url.search}`;
}

export function parseResearchSites(input: string) {
  const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length > draftInputLimits.sources) return { error: `Enter up to ${draftInputLimits.sources} website links, one per line.` };

  const sites = new Map<string, URL>();
  for (const line of lines) {
    const url = publicUrl(line);
    if (!url) return { error: "Enter public website links beginning with https:// or http://, one per line." };
    sites.set(sourceKey(url), url);
  }
  return { sites: [...sites.values()] };
}

export function formatResearchedArticle(sections: DraftSection[], reportedSources: ResearchSource[], sites: URL[]) {
  if (sections.some((section) => !section || typeof section.markdown !== "string" || !Array.isArray(section.source_urls))) return null;

  const domains = [...new Set(sites.map(researchDomain))];
  const sources = new Map<string, { url: URL; label: string }>();
  for (const source of reportedSources) {
    const url = typeof source.url === "string" ? publicUrl(source.url) : null;
    if (!url || !domains.some((domain) => researchDomain(url) === domain || url.hostname.endsWith(`.${domain}`))) continue;
    const key = sourceKey(url);
    const label = typeof source.title === "string" ? escapeMarkdownLabel(source.title.slice(0, 160)) : "";
    if (!sources.has(key) || label) sources.set(key, { url, label: label || url.hostname });
  }

  const cited = new Map<string, URL>();
  let linksNeedReview = false;
  const body = sections.map((section) => {
    const markdown = section.markdown.trim();
    if (!markdown) return "";
    if (hasDraftLinks(markdown)) linksNeedReview = true;
    const links = new Map<string, string>();
    for (const value of section.source_urls) {
      const url = typeof value === "string" ? publicUrl(value) : null;
      const key = url ? sourceKey(url) : "";
      const source = sources.get(key);
      if (!source) {
        linksNeedReview = true;
        continue;
      }
      cited.set(key, source.url);
      links.set(key, `[${source.label}](<${source.url.href}>)`);
    }

    return links.size ? `${markdown}\n\n**${links.size === 1 ? "Source" : "Sources"}** · ${[...links.values()].join(" · ")}` : markdown;
  }).filter(Boolean).join("\n\n");

  if (!cited.size) return null;

  const uncited = sites.filter((site) => {
    if (site.pathname !== "/" || site.search) return !cited.has(sourceKey(site));
    const domain = researchDomain(site);
    return ![...cited.values()].some((url) => researchDomain(url) === domain || url.hostname.endsWith(`.${domain}`));
  }).length;

  return { body, uncited, linksNeedReview };
}
