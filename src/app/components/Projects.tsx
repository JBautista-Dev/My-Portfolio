import MayaDealsPreview from "./MayaDealsPreview";
import ProjectImage from "./ProjectImage";
import ProjectShowcase from "./ProjectShowcase";
import { getSiteData } from "@/lib/content";
import { projectImageClass } from "@/lib/project-image-settings";

const isMayaDeals = (href: string) => /^https?:\/\/(?:www\.)?maya\.ph\/deals\/?(?:[?#].*)?$/i.test(href);

export default async function Projects() {
  const { projects, content } = await getSiteData();
  const selection = content["work.featured_project"];
  const featured = selection ? projects.find((project) => String(project.id) === selection
    || project.href === selection || (isMayaDeals(selection) && isMayaDeals(project.href))) : undefined;
  const mayaPreview = Boolean(featured && isMayaDeals(featured.href));
  const others = projects.filter((project) => project !== featured);

  return (
    <section id="projects" aria-labelledby="work-title" className="px-4 sm:px-8">
      <div className="mx-auto max-w-[1200px] py-16 md:py-22">
        <p className="font-mono text-[13px] text-dim">01 / selected work</p>
        <h2 id="work-title" className="mt-3 mb-10 text-[clamp(2.25rem,4.5vw,2.75rem)] leading-[1.05] font-semibold tracking-[-0.03em] md:mb-12">
          {content["projects.heading"]}
        </h2>
        {!projects.length && <p className="text-muted">{content["work.empty"]}</p>}
        {featured && (
          <article className={`grid gap-10 border-b border-border pb-14 md:pb-18 ${featured.thumbnail || mayaPreview ? "lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-12" : ""}`}>
            <div className="flex min-w-0 flex-col items-start">
              <p className="font-mono text-[13px] text-accent-text">{content["work.featured_label"]}</p>
              <h3 className="mt-4 text-[2rem] leading-[1.1] font-semibold tracking-[-0.02em]">
                {featured.title}
              </h3>
              <p className="mt-4 max-w-prose text-muted">{content["work.featured_intro"] || (mayaPreview ? content["work.maya_outcome"] : featured.description)}</p>
              {featured.tags.length > 0 && <p className="mt-5 font-mono text-[13px] text-dim">{featured.tags.join(" · ")}</p>}
              <details className="group mt-5 max-w-prose text-muted">
                <summary className="inline-flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 text-[15px] font-semibold text-text underline decoration-border-strong underline-offset-4 hover:decoration-text [&::-webkit-details-marker]:hidden">
                  <span aria-hidden="true" className="font-mono text-dim transition-transform group-open:rotate-90">›</span>
                  {content["work.featured_details"]}
                </summary>
                <p className="mt-2 leading-relaxed">{featured.description}</p>
              </details>
              <a href={featured.href} className="mt-6 inline-flex min-h-11 items-center rounded-[5px] bg-accent px-5 text-[15px] font-semibold text-accent-ink transition-colors hover:brightness-110">
                {content["work.featured_cta"] || (mayaPreview ? "Visit Maya Deals" : featured.thumb.replace(/^→\s*/, ""))}
              </a>
            </div>
            {featured.thumbnail ? (
              <div className="relative aspect-video min-w-0 overflow-hidden rounded-[6px] border border-border bg-panel-b">
                <ProjectImage src={featured.thumbnail} sizes="(min-width: 1024px) 58vw, 100vw" className={projectImageClass(featured.image_fit, featured.image_position)} />
              </div>
            ) : mayaPreview ? <MayaDealsPreview content={content} /> : null}
          </article>
        )}
        {others.length > 0 && <div className={featured ? "pt-12 md:pt-14" : ""}><ProjectShowcase projects={others} /></div>}
      </div>
    </section>
  );
}
