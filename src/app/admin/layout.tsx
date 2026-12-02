import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Portfolio Admin | Joshua Bautista",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto min-h-[80vh] max-w-6xl px-6 pb-20 pt-28 sm:pt-32">{children}</main>;
}
