import Image from "next/image";
import { isPortfolioMediaUrl } from "@/lib/portfolio-media";
import type { Project, ProjectImageFit } from "@/lib/types";

export const projectImageFitClass: Record<ProjectImageFit, string> = {
  cover: "object-cover",
  fill: "object-fill",
};

export default function ProjectImage({ src, sizes, className }: { src: string; sizes: string; className: string }) {
  return <Image src={src} alt="" fill sizes={sizes} className={className} unoptimized={isPortfolioMediaUrl(src)} />;
}

export function ProjectCover({ project, sizes, className }: { project: Project; sizes: string; className?: string }) {
  const cover = project.thumbnail || project.logo;

  return (
    <span data-project-cover className={`relative grid aspect-video place-items-center overflow-hidden bg-panel-b ${className ?? ""}`}>
      {cover ? (
        <ProjectImage key={cover} src={cover} sizes={sizes} className={projectImageFitClass[project.image_fit ?? "cover"]} />
      ) : (
        <span aria-hidden="true" className="font-grotesk text-2xl font-bold text-accent-text/50">{Array.from(project.title)[0]}</span>
      )}
    </span>
  );
}
