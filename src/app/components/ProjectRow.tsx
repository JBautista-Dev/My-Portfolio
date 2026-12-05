import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import type { Project } from "@/lib/types";
import ProjectImage, { projectImageFitClass } from "./ProjectImage";

export default function ProjectRow({ project }: { project: Project }) {
  const cover = project.thumbnail || project.logo;

  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border-soft bg-panel-a">
      <div className="relative grid aspect-video place-items-center overflow-hidden border-b border-border-soft bg-panel-b">
        {cover ? (
          <ProjectImage src={cover} sizes="(min-width: 640px) 320px, 68vw"
            className={projectImageFitClass[project.image_fit ?? "cover"]} />
        ) : (
          <span aria-hidden="true" className="font-grotesk text-6xl font-bold text-accent-text/50">{Array.from(project.title)[0]}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col items-start p-4 [overflow-wrap:anywhere] sm:p-5">
        <h3 className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl">{project.title}</h3>
        {project.tags.length > 0 && (
          <p className="mt-2 font-mono text-xs leading-relaxed text-dim">{project.tags.join(" · ")}</p>
        )}
        <p className="mt-3 text-sm leading-relaxed text-muted">{project.description}</p>
        <div className="mt-auto pt-4">
          <a href={project.href} target="_blank" rel="noopener noreferrer"
            aria-label={`${project.title} (opens in a new tab)`}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-soft px-3 text-sm font-medium text-accent-text transition-colors hover:bg-surface-soft">
            {project.thumb.replace(/^→\s*/, "")}
            <ArrowUpRightIcon aria-hidden="true" className="size-4 shrink-0" />
          </a>
        </div>
      </div>
    </article>
  );
}
