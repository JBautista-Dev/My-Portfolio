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
    <main id="main" className="min-h-screen flex items-center justify-center px-6 py-24 bg-bg">
      <div className="max-w-4xl w-full flex flex-col md:flex-row gap-10 items-center">
        <div className="flex-1">
          <h1 className="mb-6 font-grotesk text-5xl font-bold tracking-[-0.02em] text-text">{content["about.page_heading"]}</h1>
          {toParagraphs(content["about.page_intro"] || content["about.intro"]).map((text, i) => (
            <p
              key={i}
              className={
                i === 0
                  ? "text-lg leading-relaxed text-muted"
                  : "mt-5 text-lg leading-relaxed text-dim"
              }
            >
              {text}
            </p>
          ))}
          <SocialLinks links={socialLinks} />
        </div>
        {image && <div className="shrink-0">
          <Image
            className="rounded-2xl border border-border object-cover"
            src={image}
            alt={content["about.page_image_alt"]}
            unoptimized={!image.startsWith("/")}
            width={400}
            height={320}
          />
        </div>}
      </div>
    </main>
  );
}
