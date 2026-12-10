import "server-only";

import { createClient } from "@/lib/supabase/server";

export async function getActiveTemplates() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("templates")
    .select(
      "id, slug, name, category, description, is_premium"
    )
    .eq("is_active", true)
    .eq("is_listed", true)
    .order("sort_order", {
      ascending: true,
    });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function getTemplateVersionBySlug(
  slug: string
) {
  const supabase = await createClient();

  const {
    data: template,
    error: templateError,
  } = await supabase
    .from("templates")
    .select(
      "id, slug, name, category, is_premium"
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (templateError) {
    throw new Error(templateError.message);
  }

  if (!template) {
    return null;
  }

  const {
    data: version,
    error: versionError,
  } = await supabase
    .from("template_versions")
    .select(
      "id, template_id, version, design_config, content_schema"
    )
    .eq("template_id", template.id)
    .order("version", {
      ascending: false,
    })
    .limit(1)
    .maybeSingle();

  if (versionError) {
    throw new Error(versionError.message);
  }

  if (!version) {
    return null;
  }

  return {
    template,
    version,
  };
}
