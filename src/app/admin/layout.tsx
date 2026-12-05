import type { Metadata } from "next";
import { getBlogAdmin } from "@/lib/admin-auth";
import AdminNavigation from "./AdminNavigation";

export const metadata: Metadata = {
  title: "Portfolio Admin | Joshua Bautista",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getBlogAdmin();
  return (
    <>
      {admin.state === "admin" && <AdminNavigation remainingMs={admin.remainingMs} />}
      <main className="mx-auto min-h-[80vh] max-w-6xl px-4 pb-20 pt-6 sm:px-6 sm:pt-12">{children}</main>
    </>
  );
}
