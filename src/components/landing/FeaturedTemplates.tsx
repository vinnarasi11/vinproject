import { connection } from "next/server";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { getTemplateCatalog } from "@/lib/repositories/catalog.repository";

export default async function FeaturedTemplates() {
  await connection();
  const templates = (await getTemplateCatalog().catch(() => [])).slice(0, 4);
  if (!templates.length) return null;
  return (
    <section className="bg-violet-50/60 py-24">
      <div className="section-container">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-violet-700">
              OUR COLLECTION
            </p>

            <h2 className="mt-4 text-4xl text-primary-dark md:text-5xl">
              Designed to be remembered
            </h2>

            <p className="mt-4 text-gray-500">
              Explore our curated invitation designs.
            </p>
          </div>

          <Link
            href="/templates"
            className="flex items-center gap-2 text-sm font-semibold text-primary-dark"
          >
            View All Templates
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {templates.map((template) => (
            <article
              key={template.id}
              className="group overflow-hidden rounded-3xl border border-violet-100 bg-white"
            >
              <div
                style={{
                  backgroundColor: template.background,
                  color: template.accent,
                }}
                className="flex aspect-[3/4] flex-col items-center justify-center p-6 text-center"
              >
                <div className="flex h-full w-full flex-col items-center justify-center rounded-t-full border border-current p-4">
                  <Sparkles size={25} strokeWidth={1} />

                  <p className="mt-7 text-[10px] uppercase tracking-[0.25em]">
                    {template.sampleSubtitle}
                  </p>

                  <h3 className="mt-5 text-3xl italic">
                    {template.sampleTitle}
                  </h3>

                  <div className="my-6 h-px w-16 bg-current opacity-40" />

                  <p className="text-xs tracking-widest">
                    YOU ARE INVITED
                  </p>
                </div>
              </div>

              <div className="p-5">
                <p className="text-xs capitalize text-violet-700">
                  {template.category}
                </p>

                <h3 className="mt-2 text-xl font-semibold">
                  {template.name}
                </h3>

                <p className="mt-2 min-h-12 text-sm leading-6 text-gray-500">
                  {template.description}
                </p>

                <Link
                  href={`/templates?category=${template.category}`}
                  className="mt-5 block rounded-full border border-violet-200 py-3 text-center text-sm font-semibold text-primary-dark hover:bg-lavender"
                >
                  Explore Design
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
