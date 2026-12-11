import { Suspense } from "react";
import TemplateGallery from "@/components/invitations/TemplateGallery";
import { getTemplateCatalog } from "@/lib/repositories/catalog.repository";

type Props = { searchParams: Promise<{ category?: string | string[] }> };

async function DashboardTemplates({ searchParams }: Props) {
  const [{ category }, templates] = await Promise.all([searchParams, getTemplateCatalog()]);
  const selected = typeof category === "string" ? category : undefined;
  return <TemplateGallery key={selected} initialCategory={selected} templates={templates} />;
}

export default function DashboardTemplatesPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p role="status" className="p-6 text-violet-700">Loading invitation templates…</p>}>
      <DashboardTemplates searchParams={searchParams} />
    </Suspense>
  );
}
