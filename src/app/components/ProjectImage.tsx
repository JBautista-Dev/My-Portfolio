import Image from "next/image";
import { isPortfolioMediaUrl } from "@/lib/portfolio-media";
import { projectImageClass } from "@/lib/project-image-settings";
import type { Project } from "@/lib/types";

export default function ProjectImage({ src, sizes, className }: { src: string; sizes: string; className: string }) {
  return <Image src={src} alt="" fill sizes={sizes} className={className} unoptimized={isPortfolioMediaUrl(src)} />;
}

export function ProjectCover({ project, sizes, className }: { project: Project; sizes: string; className?: string }) {
  const cover = project.thumbnail || project.logo;

  return (
    <span data-project-cover className={`relative grid aspect-video place-items-center overflow-hidden bg-panel-b ${className ?? ""}`}>
      {cover ? (
        <ProjectImage key={cover} src={cover} sizes={sizes} className={projectImageClass(project.image_fit, project.image_position)} />
      ) : (
        <span aria-hidden="true" className="font-mono text-2xl text-dim">{Array.from(project.title)[0]}</span>
      )}
    </span>
  );
}
