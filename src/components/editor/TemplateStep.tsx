"use client";

import { Check } from "lucide-react";
import { TemplateMotif } from "@/components/invitations/templates/TemplateDecorations";
import type { InvitationTemplate } from "@/types/template";

export default function TemplateStep({
  selected,
  templates,
  onSelect,
}: {
  selected: string;
  templates: InvitationTemplate[];
  onSelect: (id: string) => void;
}) {
  return (
    <section>
      <h2 className="text-2xl font-semibold text-violet-950">
        Choose your invitation template
      </h2>

      <p className="mt-2 text-sm text-gray-500">
        Select a design that matches your celebration.
      </p>

      {templates.length === 0 && (
        <p className="mt-4 text-sm text-gray-500">No templates are currently available.</p>
      )}

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        {templates.map((template) => (
          <button
            type="button"
            key={template.id}
            onClick={() => onSelect(template.id)}
            aria-pressed={selected === template.id}
            className={`overflow-hidden rounded-2xl border-2 text-left transition-all ${
              selected === template.id
                ? "border-violet-600 ring-2 ring-violet-100"
                : "border-gray-100 hover:border-violet-300"
            }`}
          >
            <div className="relative flex min-h-44 flex-col items-center justify-center p-6 text-center"
              style={{ backgroundColor: template.background, color: template.accent }}
            >
              {selected === template.id && (
                <div className="absolute right-3 top-3 rounded-full bg-violet-700 p-2 text-white">
                  <Check size={16} />
                </div>
              )}

              <div className="mb-4"><TemplateMotif variant={template.category} size={25} /></div>

              <p className="font-display text-2xl">
                {template.sampleTitle}
              </p>

              <p className="mt-2 text-xs">
                {template.sampleSubtitle}
              </p>
            </div>

            <div className="bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-violet-600">
                {template.category}
              </p>

              <h3 className="mt-2 font-semibold">
                {template.name}
              </h3>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                {template.description}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
