import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import type { Project } from "@/lib/types";
import { ProjectCover } from "./ProjectImage";

export default function ProjectRow({ project }: { project: Project }) {
  return (
    <article data-project-card className="overflow-hidden rounded-[6px] border border-border bg-panel-a">
      <ProjectCover project={project} sizes="(min-width: 1288px) 760px, (min-width: 768px) calc(62.5vw - 48px), calc(100vw - 48px)"
        className="border-b border-border" />
      <div className="grid justify-items-start gap-3 p-5 [overflow-wrap:anywhere] sm:p-7">
        <h3 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.02em]">{project.title}</h3>
        {project.tags.length > 0 && (
          <p className="font-mono text-[13px] leading-relaxed text-dim">{project.tags.join(" · ")}</p>
        )}
        <p className="max-w-[36em] leading-relaxed text-muted">{project.description}</p>
        <a href={project.href} target="_blank" rel="noopener noreferrer"
          aria-label={`${project.title} (opens in a new tab)`}
          className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-border-strong px-4 text-[15px] font-semibold text-text transition-colors hover:border-text">
          {project.thumb.replace(/^→\s*/, "")}
          <ArrowUpRightIcon aria-hidden="true" className="size-4 shrink-0" />
        </a>
      </div>
    </article>
  );
}
