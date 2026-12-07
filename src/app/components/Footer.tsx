import { getSiteData } from "@/lib/content";
import Logo from "./Logo";

export default async function Footer() {
  const { content } = await getSiteData();
  return (
    // Bottom padding keeps the floating chat and theme buttons off the links.
    <footer className="border-t border-border pb-28 sm:pb-24">
      <div className="mx-auto flex max-w-[1264px] flex-wrap items-center gap-x-8 gap-y-3 px-4 py-8 font-mono text-[13px] text-dim sm:px-8">
        <Logo prefix={content["header.brand_prefix"]} suffix={content["header.brand_suffix"]} image={content["header.brand_image"]} />
        <span>{content["footer.copyright"]}</span>
        <span>{content["footer.built_with"]}</span>
        <a href="#top" className="inline-flex min-h-11 items-center text-accent-text transition-colors hover:text-text sm:ml-auto">
          {content["footer.back_to_top"]} ↑
        </a>
      </div>
    </footer>
  );
}
