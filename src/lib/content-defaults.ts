import type { Content, Project, Skill, LinkItem } from "./types";

export type ContentFieldKind = "text" | "textarea" | "terminal" | "skill-heading" | "link" | "image" | "email" | "video" | "project";
export type ContentField = [key: string, value: string, section: string, label: string, kind?: ContentFieldKind];

export const terminalContentKey = "hero.terminal_content";

const legacyTerminalDefaults = {
  "hero.terminal_prompt": "joshua@bauworks ~ %",
  "hero.terminal_cmd_1": "whoami",
  "hero.terminal_out_1": "Joshua Bautista — HubSpot CMS & WordPress Developer",
  "hero.terminal_cmd_2": "stack --list",
  "hero.terminal_out_2": "hubspot · hubl · hubdb · wordpress · php · javascript",
  "hero.terminal_cmd_3": "status > available for work",
};

export const legacyTerminalKeys = Object.keys(legacyTerminalDefaults);

export function getTerminalContent(saved: Content) {
  const transcript = saved[terminalContentKey];
  if (transcript !== undefined) return transcript.replace(/\r\n?/g, "\n");

  const legacyValue = (key: keyof typeof legacyTerminalDefaults) => saved[key] ?? legacyTerminalDefaults[key];
  return [
    legacyValue("hero.terminal_prompt"),
    `$ ${legacyValue("hero.terminal_cmd_1")}`,
    legacyValue("hero.terminal_out_1"),
    "",
    `$ ${legacyValue("hero.terminal_cmd_2")}`,
    legacyValue("hero.terminal_out_2"),
    "",
    `$ ${legacyValue("hero.terminal_cmd_3")}`,
  ].join("\n").replace(/\r\n?/g, "\n");
}

export const coreSkillsLabelKey = "about.core_skills_label";
export const workingSkillsLabelKey = "about.working_knowledge_label";

const skillHeadings = {
  [coreSkillsLabelKey]: {
    headingKey: "about.core_heading",
    noteKey: "about.core_note",
    heading: "Core Stack",
    note: "day-to-day, production work",
  },
  [workingSkillsLabelKey]: {
    headingKey: "about.working_heading",
    noteKey: "about.working_note",
    heading: "Working Knowledge",
    note: "built real projects with these — including this site",
  },
};
type SkillHeadingKey = keyof typeof skillHeadings;

export const legacySkillHeadingKeys = Object.values(skillHeadings).flatMap(({ headingKey, noteKey }) => [headingKey, noteKey]);

function getSkillHeadingCopy(key: SkillHeadingKey, saved: Content) {
  const { headingKey, noteKey, heading, note } = skillHeadings[key];
  const label = saved[key];
  if (label === undefined) {
    return {
      [headingKey]: saved[headingKey] ?? heading,
      [noteKey]: saved[noteKey] ?? note,
    };
  }

  const separator = label.indexOf("|");
  return {
    [headingKey]: (separator === -1 ? label : label.slice(0, separator)).trim(),
    [noteKey]: separator === -1 ? "" : label.slice(separator + 1).trim(),
  };
}

export function getSkillHeadings(saved: Content) {
  return {
    ...getSkillHeadingCopy(coreSkillsLabelKey, saved),
    ...getSkillHeadingCopy(workingSkillsLabelKey, saved),
  };
}

export function getSkillHeadingLabel(key: SkillHeadingKey, saved: Content) {
  const label = saved[key];
  if (label !== undefined) return label;

  const { headingKey, noteKey } = skillHeadings[key];
  const { [headingKey]: heading, [noteKey]: note } = getSkillHeadingCopy(key, saved);
  return note ? `${heading} | ${note}`.trimStart() : heading;
}

/**
 * The site's content as it ships in the repo.
 *
 * This is BOTH the fallback (used when Supabase is unconfigured, paused, or
 * unreachable) and the source for supabase/seed.sql. The dashboard uses these
 * field definitions to edit the same keys in Supabase.
 *
 * Each entry: [key, value, section, label]
 */
export const contentDefaults: ContentField[] = [
  // ---------- Header ----------
  ["header.brand_prefix", "bau", "header", "Brand text before the mark"],
  ["header.brand_suffix", "works", "header", "Brand text after the mark"],
  ["header.brand_image", "", "header", "Logo image", "image"],
  ["header.cta_label", "Get in touch", "header", "Header button text"],
  ["header.cta_href", "#contact", "header", "Header button link", "link"],

  // ---------- Hero ----------
  ["hero.eyebrow", "→ HubSpot CMS & WordPress Developer", "hero", "Small line above the big title"],
  ["hero.title_first", "Joshua", "hero", "Headline first line"],
  ["hero.title_second", "Bautista", "hero", "Headline second line"],
  [
    "hero.intro",
    "I build and maintain HubSpot CMS and WordPress sites — HubL modules, HubDB-driven content, and clean, responsive front-end work.",
    "hero",
    "Paragraph under the title",
    "textarea",
  ],
  ["hero.cta_primary_label", "View projects", "hero", "Primary button text"],
  ["hero.cta_primary_href", "#projects", "hero", "Primary button link", "link"],
  ["hero.cta_secondary_label", "Get in touch", "hero", "Secondary button text"],
  ["hero.cta_secondary_href", "#contact", "hero", "Secondary button link", "link"],
  [terminalContentKey, getTerminalContent({}), "hero", "Terminal window content", "terminal"],

  // ---------- About ----------
  ["about.heading", "About me", "about", "Homepage heading"],
  [
    "about.intro",
    "I'm a web developer specializing in HubSpot CMS and WordPress. I build and maintain sites for Maya's business units — working with HubL modules, HubDB schema design, and editor-friendly page templates that let content teams manage their own pages without touching code.\n\nI'm strongest on the CMS and front-end side (HTML, CSS, JavaScript), and I'm actively expanding into React, Next.js, and TypeScript through personal projects — including this portfolio, which I built with Next.js and Tailwind. I also work with AI assistants like Claude and ChatGPT day to day, using them to plan features, debug, and speed up development while I review and own the final code. I care about clean, maintainable code and building things that are genuinely easy to use.",
    "about",
    "Intro text — leave a blank line between paragraphs",
    "textarea",
  ],
  ["about.page_heading", "Hello! I'm Joshua", "about", "About page heading"],
  ["about.page_intro", "", "about", "About page biography (optional)", "textarea"],
  ["about.page_image", "/assets/wall.jpg", "about", "About page image", "image"],
  ["about.page_image_alt", "About Joshua", "about", "About page image description"],
  [coreSkillsLabelKey, getSkillHeadingLabel(coreSkillsLabelKey, {}), "about", "Core skills heading and note", "skill-heading"],
  [workingSkillsLabelKey, getSkillHeadingLabel(workingSkillsLabelKey, {}), "about", "Working knowledge heading and note", "skill-heading"],

  // ---------- Selected work ----------
  ["projects.heading", "Selected work", "work", "Projects section heading"],
  ["work.empty", "No projects have been published yet.", "work", "Empty projects message"],
  ["work.featured_project", "https://www.maya.ph/deals", "work", "Featured project", "project"],
  ["work.featured_label", "Case study", "work", "Featured project label"],
  ["work.featured_intro", "", "work", "Featured project introduction (optional)", "textarea"],
  ["work.maya_outcome", "I built a way for Maya’s content team to publish promotions on their own, from the searchable deals listing to each individual offer.", "work", "Maya case study introduction", "textarea"],
  ["work.featured_details", "Implementation details", "work", "Featured project details button"],
  ["work.featured_cta", "", "work", "Featured project link text (optional)"],
  ["work.preview_label", "Maya Deals page previews", "preview", "Preview group label"],
  ["work.preview_error", "The preview couldn’t play. Press the play button to retry.", "preview", "Playback error message"],
  ["work.listing_label", "Deals listing", "preview", "Listing tab label"],
  ["work.listing_alt", "Maya’s deals listing with search, category filters and promotion cards.", "preview", "Listing preview description"],
  ["work.detail_label", "Deal detail", "preview", "Detail tab label"],
  ["work.detail_alt", "A Maya Personal Loan offer with its expiry date, highlights and eligibility.", "preview", "Detail preview description"],
  ["work.listing_desktop_poster", "/work/maya-deals/listing-desktop-poster.webp", "preview", "Listing desktop poster", "image"],
  ["work.listing_mobile_poster", "/work/maya-deals/listing-mobile-poster.webp", "preview", "Listing mobile poster", "image"],
  ["work.detail_desktop_poster", "/work/maya-deals/detail-desktop-poster.webp", "preview", "Detail desktop poster", "image"],
  ["work.detail_mobile_poster", "/work/maya-deals/detail-mobile-poster.webp", "preview", "Detail mobile poster", "image"],
  ["work.listing_desktop_video", "/work/maya-deals/listing-desktop.mp4", "preview", "Listing desktop video URL", "video"],
  ["work.listing_mobile_video", "/work/maya-deals/listing-mobile.mp4", "preview", "Listing mobile video URL", "video"],
  ["work.detail_desktop_video", "/work/maya-deals/detail-desktop.mp4", "preview", "Detail desktop video URL", "video"],
  ["work.detail_mobile_video", "/work/maya-deals/detail-mobile.mp4", "preview", "Detail mobile video URL", "video"],

  // ---------- Contact ----------
  ["contact.heading_prefix", "Let's Work", "contact", "Heading first part"],
  ["contact.heading_accent", "Together", "contact", "Highlighted heading text"],
  ["contact.intro", "Have a project in mind? Send a message here.", "contact", "Introduction", "textarea"],
  ["contact.label_name", "Name", "contact", "Name field label"],
  ["contact.label_email", "Email", "contact", "Email field label"],
  ["contact.label_message", "Message", "contact", "Message field label"],
  ["contact.submit_label", "Send message", "contact", "Send button text"],
  ["contact.sending_label", "Sending…", "contact", "Sending text"],
  ["contact.success_title", "Thanks! Your message is on its way.", "contact", "Confirmation heading"],
  ["contact.success_body", "I'll get back to you as soon as I can.", "contact", "Confirmation message", "textarea"],
  ["contact.error_message", "Something went wrong. Please try again.", "contact", "Error message"],

  // ---------- Footer, blog, and search ----------
  ["footer.copyright", "Joshua Bautista © 2026", "footer", "Copyright line"],
  ["footer.built_with", "Built with Next.js & Tailwind CSS", "footer", "Credit line"],
  ["footer.back_to_top", "Back to top", "footer", "Back to top link text"],
  ["blog.heading", "Blog", "blog", "Blog page heading"],
  ["blog.intro", "Notes on CMS development, front-end work, and lessons from my projects.", "blog", "Blog introduction", "textarea"],
  ["blog.empty", "No posts have been published yet.", "blog", "Empty blog message"],
  ["blog.unavailable", "Posts are temporarily unavailable. Please check back soon.", "blog", "Blog unavailable message"],
  ["blog.post_unavailable", "Post temporarily unavailable", "blog", "Post unavailable heading"],
  ["blog.all_posts", "All posts", "blog", "Back to blog link text"],
  ["seo.title", "Joshua Bautista | Web Developer", "seo", "Site title"],
  ["seo.description", "HubSpot CMS and WordPress developer specializing in HubL modules, HubDB-driven content, and clean, responsive front-end work.", "seo", "Site description", "textarea"],
  ["seo.site_name", "Joshua Bautista", "seo", "Name shown after post titles"],
  ["seo.blog_title", "Blog | Joshua Bautista", "seo", "Blog listing title"],
  ["seo.blog_description", "Notes on CMS development and front-end work by Joshua Bautista.", "seo", "Blog listing description", "textarea"],
  ["seo.favicon", "", "seo", "Site icon (optional)", "image"],
];

export const projectDefaults: Project[] = [
  {
    title: "Maya Deals & Promos",
    description:
      "I built a custom HubL module that reads deals from HubDB, filters them by category, and sorts them by expiry for the “Ending soon” view. Each offer uses a shared CMS detail template.",
    tags: ["HubSpot", "HubL", "HubDB"],
    href: "https://www.maya.ph/deals",
    thumb: "→ maya.ph/deals",
    logo: "/Mayalogo.png",
    contain: false,
  },
  {
    title: "Maya",
    description:
      "I build reusable HubSpot modules and maintain HubDB content across Maya’s main site, Maya Center, and Maya Business.",
    tags: ["HubSpot", "HubDB", "HubL"],
    href: "https://www.maya.ph/",
    thumb: "→ maya.ph",
    logo: "/Mayalogo.png",
    contain: false,
  },
  {
    title: "Maya Bank",
    description:
      "I deploy WordPress releases for Maya Bank, update customer-facing pages, and coordinate fixes across the site.",
    tags: ["WordPress", "PHP", "HubDB"],
    href: "https://www.mayabank.ph/",
    thumb: "→ mayabank.ph",
    logo: "/Maya-Bank-logo.jpg",
    contain: false,
  },
  {
    title: "Grab Website Content Updates",
    description:
      "I publish and maintain pages and posts for Grab Philippines using its existing WordPress templates.",
    tags: ["WordPress"],
    href: "https://www.grab.com/ph/",
    thumb: "→ grab.com/ph",
    logo: "/Grab-logo.png",
    contain: false,
  },
  {
    title: "Portfolio Website",
    description:
      "I built this portfolio with Next.js and connected it to Supabase so I can edit projects, skills, and site copy without redeploying.",
    tags: ["Next.js", "TypeScript", "Tailwind CSS"],
    href: "https://github.com/JBautista-Dev/My-Portfolio",
    thumb: "→ portfolio",
    logo: "/logo-block-dark.png",
    contain: true,
  },
  {
    title: "AI-Assisted Blog",
    description:
      "I built a blog into this site where the OpenAI API researches and drafts posts with cited sources. I review and edit each draft in a custom admin editor, and Supabase cron publishes it on schedule. The writing is AI-generated; the publishing system is mine.",
    tags: ["Next.js", "OpenAI API", "Supabase"],
    href: "https://www.bauworks.space/blog",
    thumb: "→ bauworks.space/blog",
    logo: "/logo-block-dark.png",
    contain: true,
  },
];

export const skillDefaults: Skill[] = [
  { name: "HubSpot CMS", category: "core" },
  { name: "HubDB", category: "core" },
  { name: "HubL", category: "core" },
  { name: "WordPress", category: "core" },
  { name: "PHP", category: "core" },
  { name: "HTML", category: "core" },
  { name: "CSS", category: "core" },
  { name: "JavaScript", category: "core" },
  { name: "Git", category: "core" },
  { name: "Tailwind CSS", category: "working" },
  { name: "React", category: "working" },
  { name: "Next.js", category: "working" },
  { name: "TypeScript", category: "working" },
  { name: "Claude", category: "working" },
  { name: "ChatGPT", category: "working" },
];

export const marqueeDefaults: string[] = [
  "HubSpot & WordPress Developer",
  "HubSpot CMS",
  "HubL",
  "HubDB",
  "WordPress",
  "PHP",
  "Clean Code",
];

export const navLinkDefaults: LinkItem[] = [
  { label: "Projects", href: "#projects" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

export const socialLinkDefaults: LinkItem[] = [
  { label: "GitHub", href: "https://github.com/JBautista-Dev" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/joshua-bautista-8521aa278/",
  },
];
