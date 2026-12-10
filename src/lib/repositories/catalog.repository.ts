import "server-only";

import { templates as builtInTemplates } from "@/data/templates";
import { createClient } from "@/lib/supabase/server";
import type { InvitationTemplate } from "@/types/template";

function color(value: unknown, fallback: string): string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

export async function getTemplateCatalog(): Promise<InvitationTemplate[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("templates")
    .select("slug,name,category,description,template_versions(version,design_config)")
    .eq("is_active", true)
    .eq("is_listed", true)
    .order("sort_order")
    .order("name");
  if (error) throw error;

  return data.flatMap((row) => {
    const latest = [...row.template_versions].sort((a, b) => b.version - a.version)[0];
    if (!latest) return [];

    const base = builtInTemplates.find((template) => template.id === row.slug);
    const design = latest.design_config;
    return [{
      id: row.slug,
      name: row.name,
      category: row.category,
      description: row.description ?? base?.description ?? "",
      background: color(design?.backgroundColor, base?.background ?? "#faf5ff"),
      accent: color(design?.primaryColor, base?.accent ?? "#6d28d9"),
      sampleTitle: base?.sampleTitle ?? row.name,
      sampleSubtitle: base?.sampleSubtitle ?? "You are invited",
      version: latest.version,
    }];
  });
}
