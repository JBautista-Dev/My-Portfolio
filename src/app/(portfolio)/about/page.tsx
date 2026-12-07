import Image from "next/image";
import { getSiteData } from "@/lib/content";
import { toParagraphs } from "@/lib/paragraphs";
import SocialLinks from "../../components/SocialLinks";

// Next requires a literal here. Keep in sync with CONTENT_REVALIDATE
// in src/lib/supabase.ts.
export const revalidate = 3600;

export default async function AboutPage() {
  const { content, socialLinks } = await getSiteData();
  const image = content["about.page_image"];

  return (
    <main id="main" className="mx-auto min-h-[80vh] max-w-[1264px] px-4 py-14 sm:px-8 sm:py-22">
      <div className="flex flex-wrap items-start gap-12 md:gap-16">
        <div className="min-w-0 flex-[6_1_440px]">
          <p className="font-mono text-[13px] text-dim">~/about</p>
          <h1 className="mt-3 mb-8 text-[clamp(2.75rem,6vw,4.5rem)] leading-[0.98] font-semibold tracking-[-0.04em]">{content["about.page_heading"]}</h1>
          <div className="max-w-[36em] text-[18px] leading-relaxed text-muted">
            {toParagraphs(content["about.page_intro"] || content["about.intro"]).map((text, i) => (
              <p key={i} className={i ? "mt-5" : ""}>{text}</p>
            ))}
          </div>
          <SocialLinks links={socialLinks} />
        </div>
        {image && (
          <figure className="m-0 min-w-0 flex-[4_1_300px]">
            <Image
              className="h-auto w-full rounded-[6px] border border-border object-cover"
              src={image}
              alt={content["about.page_image_alt"]}
              unoptimized={!image.startsWith("/")}
              width={480}
              height={384}
            />
          </figure>
        )}
      </div>
    </main>
  );
}
