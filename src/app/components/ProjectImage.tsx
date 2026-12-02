import Image from "next/image";
import { isPortfolioMediaUrl } from "@/lib/portfolio-media";

export default function ProjectImage({ src, sizes, className }: { src: string; sizes: string; className: string }) {
  return <Image src={src} alt="" fill sizes={sizes} className={className} unoptimized={isPortfolioMediaUrl(src)} />;
}
