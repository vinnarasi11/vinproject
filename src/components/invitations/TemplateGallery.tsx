"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  Search,
  Eye,
  ArrowRight,
  X,
  LayoutTemplate,
  Heart,
  Cake,
  Gem,
  PartyPopper,
  Sparkles,
  Loader2,
} from "lucide-react";

import { toast } from "sonner";


import { getCurrentUser } from "@/services/auth.service";

import type {
  InvitationTemplate,
  EventCategory,
} from "@/types/template";

interface TemplateGalleryProps {
  initialCategory?: string;
  withinDashboard?: boolean;
  templates: InvitationTemplate[];
}

const categories = [
  {
    id: "all",
    name: "All Templates",
    icon: LayoutTemplate,
  },
  {
    id: "wedding",
    name: "Wedding",
    icon: Heart,
  },
  {
    id: "birthday",
    name: "Birthday",
    icon: Cake,
  },
  {
    id: "engagement",
    name: "Engagement",
    icon: Gem,
  },
  {
    id: "celebration",
    name: "Celebration",
    icon: PartyPopper,
  },
] as const;

const categoryLabels: Record<EventCategory, string> = {
  wedding: "Wedding",
  birthday: "Birthday",
  engagement: "Engagement",
  celebration: "Celebration",
};

export default function TemplateGallery({
  initialCategory,
  withinDashboard = false,
  templates,
}: TemplateGalleryProps) {
  const router = useRouter();

  const [selectedCategory, setSelectedCategory] =
    useState<string>(
      categories.some(
        (category) => category.id === initialCategory
      )
        ? initialCategory!
        : "all"
    );

  const [searchQuery, setSearchQuery] = useState("");

  const [previewTemplate, setPreviewTemplate] =
    useState<InvitationTemplate | null>(null);

  const [loadingTemplate, setLoadingTemplate] =
    useState<string | null>(null);

  const filteredTemplates = templates.filter((template) => {
    const matchesCategory =
      selectedCategory === "all" ||
      template.category === selectedCategory;

    const query = searchQuery.trim().toLowerCase();

    const matchesSearch =
      template.name.toLowerCase().includes(query) ||
      template.description.toLowerCase().includes(query) ||
      template.category.toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });

  // ==========================================
  // SUPABASE AUTHENTICATION
  // ==========================================

  async function handleUseTemplate(templateId: string) {
    if (loadingTemplate) return;

    setLoadingTemplate(templateId);

    try {
      if (!withinDashboard && !await getCurrentUser()) {
        toast.info("Please sign in to create an invitation.");

        router.push("/login");

        return;
      }

      setPreviewTemplate(null);

      router.push(
        `/dashboard/create?template=${encodeURIComponent(
          templateId
        )}`
      );
    } catch (error) {
      console.error("Template selection failed:", error);

      toast.error(
        "Unable to open the template. Please try again."
      );
    } finally {
      setLoadingTemplate(null);
    }
  }

  function handleResetFilters() {
    setSelectedCategory("all");
    setSearchQuery("");
  }

  return (
    <section className="min-h-screen bg-[#FAF8FF]">

      {/* HERO SECTION */}

      <div className="relative overflow-hidden border-b
                      border-violet-100 bg-gradient-to-br
                      from-violet-50 via-white to-purple-100">

        <div className="pointer-events-none absolute
                        -right-24 -top-24 h-80 w-80
                        rounded-full bg-purple-200/40 blur-3xl" />

        <div className="pointer-events-none absolute
                        -bottom-24 -left-24 h-80 w-80
                        rounded-full bg-pink-200/30 blur-3xl" />

        <div className="relative mx-auto max-w-7xl
                        px-6 py-16 text-center md:py-24">

          <div className="mb-6 inline-flex items-center
                          gap-2 rounded-full border
                          border-violet-200 bg-white
                          px-4 py-2 text-sm font-medium
                          text-violet-700">

            <Sparkles className="h-4 w-4" />

            Beautifully crafted invitations

          </div>

          <h1 className="text-4xl font-bold tracking-tight
                         text-gray-900 md:text-6xl">

            Find your perfect

            <span className="block text-violet-600">
              invitation template
            </span>

          </h1>

          <p className="mx-auto mt-6 max-w-2xl
                        text-base leading-relaxed
                        text-gray-500 md:text-lg">

            Discover elegant invitation designs for weddings,
            birthdays, engagements and every special
            celebration in your life.

          </p>

          {/* SEARCH BAR */}

          <div className="relative mx-auto mt-10 max-w-xl">

            <Search className="absolute left-5 top-1/2
                               h-5 w-5 -translate-y-1/2
                               text-gray-400" />

            <input
              type="search"
              aria-label="Search invitation templates"
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
              placeholder="Search invitation templates..."
              className="h-14 w-full rounded-2xl border
                         border-violet-100 bg-white
                         pl-14 pr-12 text-gray-700
                         shadow-sm outline-none
                         transition focus:border-violet-400
                         focus:ring-4 focus:ring-violet-100"
            />

            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="absolute right-4 top-1/2
                           -translate-y-1/2 text-gray-400
                           hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            )}

          </div>

        </div>

      </div>

      {/* TEMPLATE CONTENT */}

      <div className="mx-auto max-w-7xl px-6 py-12">

        {/* CATEGORY FILTERS */}

        <div className="mb-10 flex flex-wrap
                        items-center justify-center gap-3">

          {categories.map((category) => {
            const Icon = category.icon;

            const isActive =
              selectedCategory === category.id;

            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setSelectedCategory(category.id)
                }
                className={`inline-flex items-center gap-2
                            rounded-full border px-5 py-3
                            text-sm font-medium transition-all
                            ${
                              isActive
                                ? "border-violet-600 bg-violet-600 text-white shadow-md"
                                : "border-gray-200 bg-white text-gray-600 hover:border-violet-300 hover:text-violet-600"
                            }`}
              >

                <Icon className="h-4 w-4" />

                {category.name}

              </button>
            );
          })}

        </div>

        {/* RESULTS HEADER */}

        <div className="mb-8 flex flex-wrap items-center
                        justify-between gap-4">

          <div>

            <h2 className="text-2xl font-bold text-gray-900">

              {selectedCategory === "all"
                ? "Explore Templates"
                : `${categoryLabels[
                    selectedCategory as EventCategory
                  ]} Templates`}

            </h2>

            <p className="mt-1 text-sm text-gray-500">

              {filteredTemplates.length}{" "}
              {filteredTemplates.length === 1
                ? "template"
                : "templates"}{" "}
              available

            </p>

          </div>

          {(selectedCategory !== "all" || searchQuery) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-sm font-medium text-violet-600
                         hover:text-violet-800"
            >
              Clear filters
            </button>
          )}

        </div>

        {/* TEMPLATE GRID */}

        {filteredTemplates.length > 0 ? (

          <div className="grid grid-cols-1 gap-8
                          sm:grid-cols-2 lg:grid-cols-3
                          xl:grid-cols-4">

            {filteredTemplates.map((template) => (

              <article
                key={template.id}
                className="group overflow-hidden rounded-3xl
                           border border-gray-100 bg-white
                           shadow-sm transition-all duration-300
                           hover:-translate-y-1 hover:shadow-xl"
              >

                {/* TEMPLATE PREVIEW */}

                <div
                  className="relative flex aspect-[4/5]
                             items-center justify-center
                             overflow-hidden p-5"
                  style={{
                    backgroundColor: template.background,
                  }}
                >

                  <div
                    className="absolute inset-4 rounded-2xl
                               border opacity-40"
                    style={{
                      borderColor: template.accent,
                    }}
                  />

                  <div
                    className="absolute inset-6 rounded-xl
                               border opacity-20"
                    style={{
                      borderColor: template.accent,
                    }}
                  />

                  <div className="absolute left-4 top-4">

                    <span className="rounded-full bg-white/90
                                     px-3 py-1.5 text-xs
                                     font-medium text-gray-700
                                     shadow-sm">

                      {categoryLabels[template.category]}

                    </span>

                  </div>

                  <div
                    className="relative z-10 px-4 text-center"
                    style={{
                      color: template.accent,
                    }}
                  >

                    <Sparkles className="mx-auto mb-5
                                         h-7 w-7" />

                    <p className="mb-4 text-[10px]
                                  font-semibold uppercase
                                  tracking-[0.3em]">

                      You are invited

                    </p>

                    <h3 className="font-serif text-3xl
                                   font-semibold leading-tight">

                      {template.sampleTitle}

                    </h3>

                    <div
                      className="mx-auto my-5 h-px w-16"
                      style={{
                        backgroundColor: template.accent,
                      }}
                    />

                    <p className="text-sm leading-relaxed">

                      {template.sampleSubtitle}

                    </p>

                    <Heart className="mx-auto mt-6 h-5 w-5" />

                  </div>

                  {/* PREVIEW OVERLAY */}

                  <div className="absolute inset-0 z-20 flex
                                  items-center justify-center
                                  bg-black/25 opacity-0
                                  transition-opacity duration-300
                                  group-hover:opacity-100
                                  group-focus-within:opacity-100">

                    <button
                      type="button"
                      onClick={() =>
                        setPreviewTemplate(template)
                      }
                      className="inline-flex items-center gap-2
                                 rounded-full bg-white px-5 py-3
                                 text-sm font-semibold
                                 text-gray-800 shadow-lg"
                    >

                      <Eye className="h-4 w-4" />

                      Preview Template

                    </button>

                  </div>

                </div>

                {/* TEMPLATE INFORMATION */}

                <div className="p-5">

                  <h3 className="text-lg font-bold text-gray-900">

                    {template.name}

                  </h3>

                  <p className="mt-2 min-h-12 text-sm
                                leading-relaxed text-gray-500">

                    {template.description}

                  </p>

                  <div className="mt-5 flex items-center gap-2">

                    <button
                      type="button"
                      aria-label={`Preview ${template.name}`}
                      onClick={() =>
                        setPreviewTemplate(template)
                      }
                      className="flex h-11 w-11 shrink-0
                                 items-center justify-center
                                 rounded-xl border
                                 border-gray-200 text-gray-600
                                 transition hover:border-violet-300
                                 hover:bg-violet-50
                                 hover:text-violet-600"
                    >

                      <Eye className="h-5 w-5" />

                    </button>

                    <button
                      type="button"
                      disabled={loadingTemplate !== null}
                      onClick={() =>
                        handleUseTemplate(template.id)
                      }
                      className="flex min-h-11 flex-1
                                 items-center justify-center
                                 gap-2 rounded-xl bg-violet-600
                                 px-3 py-2 text-sm font-semibold
                                 text-white transition
                                 hover:bg-violet-700
                                 disabled:cursor-not-allowed
                                 disabled:opacity-60"
                    >

                      {loadingTemplate === template.id ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />

                          Opening...
                        </>
                      ) : (
                        <>
                          Use Template

                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}

                    </button>

                  </div>

                </div>

              </article>

            ))}

          </div>

        ) : (

          /* EMPTY STATE */

          <div className="rounded-3xl border border-dashed
                          border-violet-200 bg-white
                          px-6 py-20 text-center">

            <div className="mx-auto mb-5 flex h-20 w-20
                            items-center justify-center
                            rounded-full bg-violet-50">

              <Search className="h-9 w-9 text-violet-400" />

            </div>

            <h3 className="text-xl font-bold text-gray-900">

              No templates found

            </h3>

            <p className="mt-3 text-gray-500">

              Try another search or select a different category.

            </p>

            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-6 rounded-xl bg-violet-600
                         px-6 py-3 font-medium text-white
                         hover:bg-violet-700"
            >

              Explore all templates

            </button>

          </div>

        )}

      </div>

      {/* TEMPLATE PREVIEW MODAL */}

      {previewTemplate && (

        <div
          className="fixed inset-0 z-[100] flex
                     items-center justify-center
                     bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setPreviewTemplate(null)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setPreviewTemplate(null);
            }
          }}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Preview ${previewTemplate.name}`}
            className="relative max-h-[90vh] w-full
                       max-w-4xl overflow-y-auto
                       rounded-3xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >

            {/* CLOSE BUTTON */}

            <button
              type="button"
              aria-label="Close preview"
              onClick={() => setPreviewTemplate(null)}
              className="absolute right-4 top-4 z-30
                         flex h-10 w-10 items-center
                         justify-center rounded-full
                         bg-white text-gray-600 shadow-md
                         hover:bg-gray-100"
            >

              <X className="h-5 w-5" />

            </button>

            <div className="grid md:grid-cols-2">

              {/* LARGE TEMPLATE PREVIEW */}

              <div
                className="relative flex min-h-[400px]
                           items-center justify-center
                           overflow-hidden p-10 md:min-h-[550px]"
                style={{
                  backgroundColor: previewTemplate.background,
                }}
              >

                <div
                  className="absolute inset-5 rounded-2xl
                             border opacity-40"
                  style={{
                    borderColor: previewTemplate.accent,
                  }}
                />

                <div
                  className="absolute inset-8 rounded-xl
                             border opacity-20"
                  style={{
                    borderColor: previewTemplate.accent,
                  }}
                />

                <div
                  className="relative z-10 text-center"
                  style={{
                    color: previewTemplate.accent,
                  }}
                >

                  <Sparkles className="mx-auto mb-8 h-10 w-10" />

                  <p className="mb-5 text-xs font-medium
                                uppercase tracking-[0.3em]">

                    You are warmly invited

                  </p>

                  <h2 className="font-serif text-4xl
                                 font-bold md:text-5xl">

                    {previewTemplate.sampleTitle}

                  </h2>

                  <div
                    className="mx-auto my-6 h-px w-20"
                    style={{
                      backgroundColor: previewTemplate.accent,
                    }}
                  />

                  <p className="text-base leading-relaxed">

                    {previewTemplate.sampleSubtitle}

                  </p>

                  <Heart className="mx-auto mt-8 h-7 w-7" />

                </div>

              </div>

              {/* TEMPLATE DETAILS */}

              <div className="flex flex-col justify-center
                              p-8 md:p-10">

                <span className="mb-4 w-fit rounded-full
                                 bg-violet-100 px-4 py-2
                                 text-xs font-semibold
                                 text-violet-700">

                  {categoryLabels[previewTemplate.category]}

                </span>

                <h2 className="text-3xl font-bold text-gray-900">

                  {previewTemplate.name}

                </h2>

                <p className="mt-4 leading-relaxed text-gray-500">

                  {previewTemplate.description}

                </p>

                <div className="my-7 space-y-4">

                  {[
                    "Fully customizable invitation",
                    "Personalized event details",
                    "Custom colours and images",
                    "Mobile-friendly design",
                    "Guest RSVP support",
                    "Shareable invitation link",
                  ].map((feature) => (

                    <div
                      key={feature}
                      className="flex items-center gap-3
                                 text-sm text-gray-600"
                    >

                      <Sparkles className="h-4 w-4
                                           shrink-0
                                           text-violet-500" />

                      {feature}

                    </div>

                  ))}

                </div>

                <button
                  type="button"
                  disabled={loadingTemplate !== null}
                  onClick={() =>
                    handleUseTemplate(previewTemplate.id)
                  }
                  className="flex min-h-14 w-full
                             items-center justify-center
                             gap-3 rounded-xl bg-violet-600
                             px-5 py-3 font-semibold
                             text-white transition
                             hover:bg-violet-700
                             disabled:opacity-60"
                >

                  {loadingTemplate === previewTemplate.id ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />

                      Opening template...
                    </>
                  ) : (
                    <>
                      Customize This Template

                      <ArrowRight className="h-5 w-5" />
                    </>
                  )}

                </button>

                {!withinDashboard && (
                  <p className="mt-4 text-center text-xs text-gray-500">
                    Sign in to personalize your invitation.
                  </p>
                )}

              </div>

            </div>

          </div>

        </div>

      )}

    </section>
  );
}
