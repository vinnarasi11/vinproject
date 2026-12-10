import { Suspense } from "react";
import TemplateGallery from "@/components/invitations/TemplateGallery";
import { getTemplateCatalog } from "@/lib/repositories/catalog.repository";

type Props = { searchParams: Promise<{ category?: string }> };

async function DashboardTemplates({ searchParams }: Props) {
  const [{ category }, templates] = await Promise.all([searchParams, getTemplateCatalog()]);
  return <TemplateGallery initialCategory={category} templates={templates} withinDashboard />;
}

export default function DashboardTemplatesPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p role="status" className="p-6 text-violet-700">Loading invitation templates…</p>}>
      <DashboardTemplates searchParams={searchParams} />
    </Suspense>
  );
}
