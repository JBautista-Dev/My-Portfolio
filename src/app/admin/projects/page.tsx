import Link from "next/link";
import { PlusIcon } from "@heroicons/react/24/outline";
import { requireBlogAdmin } from "@/lib/admin-auth";
import { buttonClass, primaryClass } from "../controls";

type ProjectListItem = { id: number; title: string; published: boolean };

export default async function ProjectAdminPage() {
  const client = await requireBlogAdmin();
  const { data: projects, error } = await client.from("projects").select("id, title, published")
    .order("sort_order").order("id").returns<ProjectListItem[]>();

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Projects</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin" className={buttonClass}>Blog posts</Link>
          <Link href="/" className={buttonClass}>View portfolio</Link>
        </div>
      </div>
      <section aria-labelledby="projects-title" className="mt-10 overflow-hidden rounded-2xl border border-border-soft bg-panel-a">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-7">
          <h2 id="projects-title" className="text-xl font-semibold">Selected work</h2>
          <Link href="/admin/projects/new" className={primaryClass}><PlusIcon aria-hidden="true" className="size-4" /> New project</Link>
        </div>
        {error && <p role="alert" className="px-5 py-7 text-muted sm:px-7">Projects could not be loaded. Verify the Supabase setup.</p>}
        {projects?.length === 0 && <p className="px-5 py-7 text-muted sm:px-7">No projects yet.</p>}
        {Boolean(projects?.length) && (
          <ul className="divide-y divide-border">
            {projects?.map((project) => (
              <li key={project.id}>
                <Link href={`/admin/projects/${project.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 px-5 py-4 hover:bg-surface-soft focus-visible:outline-offset-[-4px] sm:px-7">
                  <span className="break-words font-semibold">{project.title}</span>
                  <span className={`text-sm ${project.published ? "text-accent-text" : "text-muted"}`}>{project.published ? "Published" : "Hidden"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
