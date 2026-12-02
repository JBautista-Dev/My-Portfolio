import type { Metadata } from "next";
import AdminNavigation from "./AdminNavigation";

export const metadata: Metadata = {
  title: "Portfolio Admin | Joshua Bautista",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AdminNavigation />
      <main className="mx-auto min-h-[80vh] max-w-6xl px-6 pb-20 pt-8 sm:pt-12">{children}</main>
    </>
  );
}
