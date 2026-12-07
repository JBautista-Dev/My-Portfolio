import SocialLinks from "./SocialLinks";
import { toParagraphs } from "@/lib/paragraphs";
import type { Content, LinkItem } from "@/lib/types";

function SkillGroup({ heading, note, skills }: { heading: string; note: string; skills: string[] }) {
  return (
    <div>
      <h3 className="text-base font-semibold">{heading}</h3>
      {note && <p className="font-mono text-[13px] text-dim">{"// "}{note}</p>}
      <ul className="mt-3 grid grid-cols-2 border-t border-border font-mono text-sm">
        {skills.map((skill) => (
          <li key={skill} className="border-b border-border py-2.5">{skill}</li>
        ))}
      </ul>
    </div>
  );
}

export default function AboutClient({
  content,
  coreSkills,
  workingSkills,
  socialLinks,
}: {
  content: Content;
  coreSkills: string[];
  workingSkills: string[];
  socialLinks: LinkItem[];
}) {
  return (
    <section id="about" aria-labelledby="about-title" className="px-4 sm:px-8">
      <div className="mx-auto flex max-w-[1200px] flex-wrap gap-14 border-t border-border py-16 md:py-22">
        <div className="min-w-0 flex-[6_1_440px]">
          <p className="font-mono text-[13px] text-dim">02 / about</p>
          <h2 id="about-title" className="mt-3 mb-7 text-[clamp(2.25rem,4.5vw,2.75rem)] leading-[1.05] font-semibold tracking-[-0.03em]">
            {content["about.heading"]}
          </h2>
          <div className="max-w-[36em] text-muted">
            {toParagraphs(content["about.intro"]).map((text, i) => (
              <p key={i} className={i ? "mt-4" : ""}>{text}</p>
            ))}
          </div>
          <SocialLinks links={socialLinks} />
        </div>

        {(coreSkills.length > 0 || workingSkills.length > 0) && (
          <div className="flex min-w-0 flex-[4_1_320px] flex-col gap-9">
            {coreSkills.length > 0 && <SkillGroup heading={content["about.core_heading"]} note={content["about.core_note"]} skills={coreSkills} />}
            {workingSkills.length > 0 && <SkillGroup heading={content["about.working_heading"]} note={content["about.working_note"]} skills={workingSkills} />}
          </div>
        )}
      </div>
    </section>
  );
}
