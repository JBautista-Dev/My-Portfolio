import Image from "next/image";

export default function Logo({ prefix, suffix, image }: { prefix: string; suffix: string; image: string }) {
  if (image) return <Image unoptimized src={image} alt="" width={140} height={28} className="h-7 w-auto max-w-40 object-contain" />;

  return (
    <span className="flex items-center font-grotesk text-xl leading-none select-none">
      <span className="font-bold text-text">{prefix}</span>
      <span
        aria-hidden="true"
        className="mx-[3px] inline-block h-[18px] w-[11px] rounded-[4px] bg-accent"
      />
      <span className="font-normal text-dim">{suffix}</span>
    </span>
  );
}
