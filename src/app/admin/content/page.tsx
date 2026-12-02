import Link from "next/link";
import { requireBlogAdmin } from "@/lib/admin-auth";
import { contentDefaults, marqueeDefaults, navLinkDefaults, skillDefaults, socialLinkDefaults } from "@/lib/content-defaults";
import { collectionForSection, orderLegacyNavigation, siteCollectionMarker, siteContentSections, type SiteCollection, type SiteCollectionRow, type SiteContentSection } from "@/lib/site-editor";
import AdminLinkStatus from "../AdminLinkStatus";
import SiteCollectionEditor from "./SiteCollectionEditor";
import SiteCopyEditor from "./SiteCopyEditor";

function visibleRows(collection: SiteCollection, rows: SiteCollectionRow[], saved: boolean): SiteCollectionRow[] {
  if (saved) return rows;
  if (collection === "skills") {
    const present = new Set(rows.map(({ category }) => category));
    return [...rows, ...skillDefaults.filter(({ category }) => !present.has(category)).map((skill) => ({ id: null, ...skill }))];
  }
  if (collection === "marquee_items") return rows.length ? rows : marqueeDefaults.map((label) => ({ id: null, label }));
  if (collection === "social_links") return rows.length ? rows : socialLinkDefaults.map((link) => ({ id: null, ...link }));
  const links = rows.length ? rows : navLinkDefaults.map((link) => ({ id: null, ...link }));
  return orderLegacyNavigation(links.map((row) => ({ ...row, label: row.label ?? "", href: row.href ?? "" })));
}

export default async function SiteContentPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const client = await requireBlogAdmin();
  const { section: requested } = await searchParams;
  const section = requested && Object.hasOwn(siteContentSections, requested) ? requested as SiteContentSection : "hero";
  const fields = contentDefaults.filter(([, , group]) => group === section);
  const collection = collectionForSection[section];
  const keys = fields.map(([key]) => key);
  if (collection) keys.push(siteCollectionMarker(collection));
  const columns = collection === "skills" ? "id, name, category" : collection === "marquee_items" ? "id, label" : "id, label, href";

  const [copy, list, projects] = await Promise.all([
    client.from("site_content").select("key, value").in("key", keys),
    collection ? client.from(collection).select(columns).order("sort_order").order("id").returns<SiteCollectionRow[]>() : null,
    section === "work" ? client.from("projects").select("id, title, href").eq("published", true).order("sort_order") : null,
  ]);
  const values = Object.fromEntries(fields.map(([key, fallback]) => [key, fallback]));
  for (const { key, value } of copy.data ?? []) values[key] = value;

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Site content</h1>
      <nav aria-label="Content sections" className="mt-6 flex flex-wrap gap-1 border-b border-border pb-4">
        {Object.entries(siteContentSections).map(([key, label]) => (
          <Link key={key} href={`/admin/content?section=${key}`} aria-current={key === section ? "page" : undefined}
            className={`relative rounded-lg px-3 py-2 text-sm font-semibold ${key === section ? "bg-surface-soft text-accent-text" : "text-muted hover:text-text"}`}>
            {label}
            <AdminLinkStatus />
          </Link>
        ))}
      </nav>

      {copy.error ? (
        <p role="alert" className="mt-6 text-muted">Site content could not be loaded. Refresh the page to try again.</p>
      ) : (
        <SiteCopyEditor key={section} section={section} fields={fields} values={values} projects={projects?.data ?? []} />
      )}

      {collection && (copy.error || list?.error ? (
        <p role="alert" className="mt-6 text-muted">This list could not be loaded. Refresh the page to try again.</p>
      ) : (
        <SiteCollectionEditor key={collection} collection={collection} expected={list?.data ?? []}
          rows={visibleRows(collection, list?.data ?? [], values[siteCollectionMarker(collection)] === "true")} />
      ))}
    </>
  );
}
