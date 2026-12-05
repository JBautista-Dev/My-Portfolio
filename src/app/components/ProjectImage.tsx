import Image from "next/image";
import { isPortfolioMediaUrl } from "@/lib/portfolio-media";
import type { ProjectImageFit } from "@/lib/types";

export const projectImageFitClass: Record<ProjectImageFit, string> = {
  cover: "object-cover",
  fill: "object-fill",
};

export default function ProjectImage({ src, sizes, className }: { src: string; sizes: string; className: string }) {
  return <Image src={src} alt="" fill sizes={sizes} className={className} unoptimized={isPortfolioMediaUrl(src)} />;
}
