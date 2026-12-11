import { Suspense } from "react";
import { redirect } from "next/navigation";

type Props = { searchParams: Promise<{ category?: string | string[] }> };

async function CatalogRedirect({ searchParams }: Props) {
  const { category } = await searchParams;
  const query = typeof category === "string" ? `?category=${encodeURIComponent(category)}` : "";
  return redirect(`/dashboard/templates${query}`);
}

export default function TemplatesPage({ searchParams }: Props) {
  return (
    <Suspense>
      <CatalogRedirect searchParams={searchParams} />
    </Suspense>
  );
}
