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
    <div className="min-h-dvh text-sm lg:flex">
      {admin.state === "admin" && <AdminNavigation remainingMs={admin.remainingMs} />}
      <main className="mx-auto w-full max-w-[1120px] min-w-0 px-4 pt-6 pb-20 sm:px-8 sm:pt-8">{children}</main>
    </div>
  );
}
