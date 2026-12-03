import AdminSectionLink from "../AdminSectionLink";

export default function ProjectNavigation({ active }: { active: "projects" | "case-study" }) {
  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Projects</h1>
      <nav aria-label="Project sections" className="mt-6 flex flex-wrap gap-1 border-b border-border pb-4">
        <AdminSectionLink href="/admin/projects" active={active === "projects"}>All projects</AdminSectionLink>
        <AdminSectionLink href="/admin/projects/case-study" active={active === "case-study"}>Case study</AdminSectionLink>
      </nav>
    </>
  );
}
