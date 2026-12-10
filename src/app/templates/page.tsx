import type { Metadata } from "next";
import { Suspense } from "react";

import Navbar from "@/components/layout/Navbar";
import { getTemplateCatalog } from "@/lib/repositories/catalog.repository";
import Footer from "@/components/layout/Footer";
import TemplateGallery from "@/components/invitations/TemplateGallery";

export const metadata: Metadata = {
  title: "Invitation Templates | Invite Studio",
  description:
    "Explore beautiful wedding, birthday, engagement and celebration invitation templates.",
};

interface TemplatesPageProps {
  searchParams: Promise<{
    category?: string;
  }>;
}

async function TemplatesContent({
  searchParams,
}: TemplatesPageProps) {
  const params = await searchParams;

  return (
    <TemplateGallery
      initialCategory={params.category}
      templates={await getTemplateCatalog()}
    />
  );
}

function TemplatesLoading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-700" />

      <p className="text-sm text-gray-500">
        Loading invitation templates...
      </p>
    </div>
  );
}

export default function TemplatesPage({
  searchParams,
}: TemplatesPageProps) {
  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-cream">
        <Suspense fallback={<TemplatesLoading />}>
          <TemplatesContent
            searchParams={searchParams}
          />
        </Suspense>
      </main>

      <Footer />
    </>
  );
}
