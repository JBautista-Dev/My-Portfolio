import type { Content } from "@/lib/types";

const primaryClass = "inline-flex min-h-11 items-center rounded-[5px] bg-accent px-5 text-[15px] font-semibold text-accent-ink transition-colors hover:brightness-110";
const secondaryClass = "inline-flex min-h-11 items-center rounded-[5px] border border-border-strong px-5 text-[15px] font-semibold text-text transition-colors hover:border-text";

// The hero is static: no parallax, no typing, no window chrome. The terminal
// content is shown as a plain code-style block, like a README snippet.
export default function ParallaxHeroClient({ content }: { content: Content }) {
  const showPrimary = content["hero.cta_primary_label"] && content["hero.cta_primary_href"];
  const secondaryLabel = content["hero.cta_secondary_label"];
  const secondaryHref = content["hero.cta_secondary_href"];
  const opensContactForm = secondaryHref === "#contact" || secondaryHref === "/#contact";
  const [terminalTitle, ...terminalLines] = content["hero.terminal_content"].split("\n");

  return (
    <section id="home" className="px-4 sm:px-8">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-end gap-x-14 gap-y-10 pt-12 pb-12 sm:pt-24 md:pb-18">
        <div className="min-w-0 flex-[7_1_520px]">
          <p className="font-mono text-[13px] text-muted">{content["hero.eyebrow"]}</p>
          <h1 className="mt-6 text-[clamp(3.5rem,9vw,7.25rem)] leading-[0.92] font-semibold tracking-[-0.04em] sm:mt-7">
            {content["hero.title_first"]}
            <br />
            <span className="text-muted">{content["hero.title_second"]}</span>
          </h1>
          <p className="mt-6 max-w-[34em] text-[17px] leading-relaxed text-muted sm:mt-8 sm:text-[19px]">
            {content["hero.intro"]}
          </p>
          {(showPrimary || (secondaryLabel && secondaryHref)) && (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {showPrimary && (
                <a href={content["hero.cta_primary_href"]} className={`${primaryClass} justify-center`}>
                  {content["hero.cta_primary_label"]}
                </a>
              )}
              {secondaryLabel && secondaryHref && (opensContactForm ? (
                <button type="button" popoverTarget="contact-chat" popoverTargetAction="show" className={`${secondaryClass} justify-center`}>
                  {secondaryLabel}
                </button>
              ) : (
                <a href={secondaryHref} className={`${secondaryClass} justify-center`}>{secondaryLabel}</a>
              ))}
            </div>
          )}
        </div>

        {content["hero.terminal_content"].trim() && (
          <figure className="m-0 min-w-0 flex-[4_1_340px] overflow-hidden rounded-[6px] border border-border bg-panel-a">
            <figcaption className="border-b border-border px-4 py-2.5 font-mono text-[13px] whitespace-pre-wrap text-dim [overflow-wrap:anywhere]">
              {terminalTitle}
            </figcaption>
            <pre className="m-0 px-4 py-4 font-mono text-[13.5px] leading-[1.6] whitespace-pre-wrap text-muted [overflow-wrap:anywhere]">
              {terminalLines.map((line, index) => {
                const command = line.startsWith("$ ");
                return (
                  <span key={index} className={`block min-h-[1lh] ${command ? "text-text" : ""}`}>
                    {command ? <><span className="text-accent-text">$</span>{line.slice(1)}</> : line}
                  </span>
                );
              })}
            </pre>
          </figure>
        )}
      </div>
    </section>
  );
}
