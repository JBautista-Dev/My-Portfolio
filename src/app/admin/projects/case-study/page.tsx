import { requireBlogAdmin } from "@/lib/admin-auth";
import { contentDefaults, type ContentField } from "@/lib/content-defaults";
import SiteCopyEditor from "../../content/SiteCopyEditor";
import ProjectNavigation from "../ProjectNavigation";

const caseStudyFields = contentDefaults.filter(([, , section]) => section === "work");
const mediaFields = contentDefaults.filter(([, , section]) => section === "preview");
const keys = [...caseStudyFields, ...mediaFields].map(([key]) => key);

export default async function ProjectCaseStudyPage() {
  const client = await requireBlogAdmin();
  const [copy, projects] = await Promise.all([
    client.from("site_content").select("key, value").in("key", keys),
    client.from("projects").select("id, title, href").eq("published", true).order("sort_order"),
  ]);
  const savedValues = Object.fromEntries((copy.data ?? []).map(({ key, value }) => [key, value]));
  const valuesFor = (fields: ContentField[]) => Object.fromEntries(fields.map(([key, fallback]) => [key, savedValues[key] ?? fallback]));

  return (
    <>
      <ProjectNavigation active="case-study" />
      {copy.error ? (
        <p role="alert" className="mt-6 text-muted">Case study settings could not be loaded. Refresh the page to try again.</p>
      ) : (
        <>
          <SiteCopyEditor section="work" fields={caseStudyFields} values={valuesFor(caseStudyFields)} projects={projects.data ?? []} />
          <div id="case-study-media" className="scroll-mt-6">
            <SiteCopyEditor section="preview" fields={mediaFields} values={valuesFor(mediaFields)} />
          </div>
        </>
      )}
    </>
  );
}
