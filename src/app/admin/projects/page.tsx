import Link from "next/link";
import { PlusIcon } from "@heroicons/react/24/outline";
import { requireBlogAdmin } from "@/lib/admin-auth";
import { primaryClass } from "../controls";
import ProjectNavigation from "./ProjectNavigation";
import ProjectOrderList, { type ProjectListItem } from "./ProjectOrderList";

export default async function ProjectAdminPage() {
  const client = await requireBlogAdmin();
  const { data: projects, error } = await client.from("projects").select("id, title, published")
    .order("sort_order").order("id").returns<ProjectListItem[]>();

  return (
    <>
      <ProjectNavigation active="projects" />
      <section aria-labelledby="projects-title" className="mt-10 overflow-hidden rounded-[6px] border border-border bg-panel-a">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-7">
          <h2 id="projects-title" className="text-[15px] font-semibold">Selected work</h2>
          <Link href="/admin/projects/new" prefetch={false} className={primaryClass}><PlusIcon aria-hidden="true" className="size-4" /> New project</Link>
        </div>
        {error && <p role="alert" className="px-5 py-7 text-muted sm:px-7">Projects could not be loaded. Verify the Supabase setup.</p>}
        {projects?.length === 0 && <p className="px-5 py-7 text-muted sm:px-7">No projects yet.</p>}
        {Boolean(projects?.length) && (
          <ProjectOrderList key={projects?.map((project) => project.id).sort((a, b) => a - b).join()} projects={projects ?? []} />
        )}
      </section>
    </>
  );
}
