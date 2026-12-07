import { requireBlogAdmin } from "@/lib/admin-auth";
import MediaLibraryManager from "./MediaLibraryManager";

export default async function MediaLibraryPage() {
  await requireBlogAdmin();
  return (
    <>
      <h1 className="text-[22px] font-semibold tracking-[-0.01em]">Media library</h1>
      <MediaLibraryManager />
    </>
  );
}
