import HeaderClient from "./HeaderClient";
import ContactClient from "./ContactClient";
import { getSiteData } from "@/lib/content";
import { blogVisibilityKeys } from "@/lib/blog-post";
import { orderLegacyNavigation, siteCollectionMarker } from "@/lib/site-editor";

// Navigation fragments belong to the homepage, including CMS-provided CTAs.
function homeHref(href: string) {
  return href.startsWith("#") ? `/${href}` : href;
}

function isBlogLink(href: string) {
  return /^(?:(?:https?:)?\/\/(?:www\.)?bauworks\.space)?\/blog\/?(?:[?#].*)?$/i.test(href);
}

export default async function Header() {
  const { content, navLinks } = await getSiteData();
  const showBlog = content[blogVisibilityKeys.menu] === "true";
  const ordered = content[siteCollectionMarker("nav_links")] === "true" ? navLinks : orderLegacyNavigation(navLinks);
  const links = ordered
    .filter((link) => showBlog || !isBlogLink(link.href))
    .map((link) => ({ ...link, href: homeHref(link.href) }));
  if (showBlog && !links.some((link) => isBlogLink(link.href))) {
    links.push({ label: "Blog", href: "/blog" });
  }
  return (
    <HeaderClient
      navLinks={links}
      brand={{ prefix: content["header.brand_prefix"], suffix: content["header.brand_suffix"], image: content["header.brand_image"] }}
      ctaLabel={content["header.cta_label"]}
      ctaHref={homeHref(content["header.cta_href"] || "#contact")}
      floatingContact={<ContactClient content={content} />}
    />
  );
}
