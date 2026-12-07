import { getSiteData } from "@/lib/content";

// Marquee items render as one static line of focus areas — no scrolling.
export default async function Marquee() {
  const { marqueeItems } = await getSiteData();
  if (!marqueeItems.length) return null;

  return (
    <div className="px-4 sm:px-8">
      <ul aria-label="Focus areas" className="mx-auto flex max-w-[1200px] flex-wrap gap-x-2 border-y border-border py-4 font-mono text-[13px] text-dim">
        {marqueeItems.map((item, i) => (
          <li key={`${item}:${i}`} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">·</span>}
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
