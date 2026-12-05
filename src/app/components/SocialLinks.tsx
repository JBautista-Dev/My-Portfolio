import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import type { LinkItem } from "@/lib/types";

export default function SocialLinks({ links }: { links: LinkItem[] }) {
  if (!links.length) return null;

  return (
    <ul aria-label="Social profiles" className="mt-6 flex flex-wrap gap-2.5">
      {links.map(({ label, href }) => (
        <li key={`${label}:${href}`}>
          <a href={href} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-strong px-4 text-sm font-semibold text-text transition-colors hover:border-accent-text hover:text-accent-text">
            {label}
            <ArrowUpRightIcon aria-hidden="true" className="size-4" />
          </a>
        </li>
      ))}
    </ul>
  );
}
