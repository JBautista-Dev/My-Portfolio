import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBlogAdmin } from "@/lib/admin-auth";
import { isMissingProjectImageSetting, isProjectId, type AdminProject } from "@/lib/admin-project";
import ProjectEditor from "./ProjectEditor";

export default async function ProjectEditorPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const client = await requireBlogAdmin();
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const isNew = id === "new";
  if (!isNew && !isProjectId(id)) notFound();

  let project: AdminProject | null = null;
  let loadFailed = false;
  if (!isNew) {
    const fields = "id, title, description, href, thumb, tags, logo, thumbnail, contain, published, sort_order, updated_at";
    const readProject = (columns: string) => client.from("projects").select(columns).eq("id", id).maybeSingle<AdminProject>();
    let result = await readProject(`${fields}, image_fit, image_position`);
    if (isMissingProjectImageSetting(result.error, "image_position")) result = await readProject(`${fields}, image_fit`);
    if (isMissingProjectImageSetting(result.error, "image_fit")) result = await readProject(fields);
    loadFailed = Boolean(result.error);
    if (!result.data && !loadFailed) notFound();
    project = result.data;
  }

  return (
    <>
      <Link href="/admin/projects" className="text-sm font-semibold text-accent-text hover:underline">All projects</Link>
      <h1 className="mt-4 mb-7 text-4xl font-bold tracking-tight sm:text-5xl">{isNew ? "New project" : "Edit project"}</h1>
      {saved === "1" && <p role="status" className="mb-5 text-sm font-medium text-accent-text">Project saved.</p>}
      {loadFailed ? (
        <p role="alert" className="text-muted">The project could not be loaded. Verify the Supabase setup.</p>
      ) : (
        <ProjectEditor key={`${id}:${project?.updated_at ?? ""}`} project={project} version={project?.updated_at ?? crypto.randomUUID()} />
      )}
    </>
  );
}
