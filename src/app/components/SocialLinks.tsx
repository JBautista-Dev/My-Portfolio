import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import type { LinkItem } from "@/lib/types";

export default function SocialLinks({ links }: { links: LinkItem[] }) {
  if (!links.length) return null;

  return (
    <ul aria-label="Social profiles" className="mt-7 flex flex-wrap gap-3">
      {links.map(({ label, href }) => (
        <li key={`${label}:${href}`}>
          <a href={href} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-border-strong px-4 text-[15px] font-semibold text-text transition-colors hover:border-text">
            {label}
            <ArrowUpRightIcon aria-hidden="true" className="size-4" />
          </a>
        </li>
      ))}
    </ul>
  );
}
