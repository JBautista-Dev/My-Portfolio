import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import type { Project } from "@/lib/types";
import { ProjectCover } from "./ProjectImage";

export default function ProjectRow({ project }: { project: Project }) {
  return (
    <article data-project-card className="overflow-hidden rounded-2xl border border-border-soft bg-panel-a">
      <ProjectCover project={project} sizes="(min-width: 1288px) 760px, (min-width: 768px) calc(62.5vw - 48px), calc(100vw - 48px)"
        className="border-b border-border-soft" />
      <div className="grid justify-items-start gap-3 p-5 [overflow-wrap:anywhere] sm:p-7">
        <h3 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{project.title}</h3>
        {project.tags.length > 0 && (
          <p className="font-mono text-xs leading-relaxed text-dim">{project.tags.join(" · ")}</p>
        )}
        <p className="max-w-prose text-sm leading-relaxed text-muted sm:text-base">{project.description}</p>
        <a href={project.href} target="_blank" rel="noopener noreferrer"
          aria-label={`${project.title} (opens in a new tab)`}
          className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-soft px-3 text-sm font-medium text-accent-text transition-colors hover:bg-surface-soft">
          {project.thumb.replace(/^→\s*/, "")}
          <ArrowUpRightIcon aria-hidden="true" className="size-4 shrink-0" />
        </a>
      </div>
    </article>
  );
}
