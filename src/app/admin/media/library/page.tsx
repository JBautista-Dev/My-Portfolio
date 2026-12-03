import { requireBlogAdmin } from "@/lib/admin-auth";
import MediaLibraryManager from "./MediaLibraryManager";

export default async function MediaLibraryPage() {
  await requireBlogAdmin();
  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Media library</h1>
      <MediaLibraryManager />
    </>
  );
}
