
import "server-only";

import type { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

import type {
  CreateInvitationInput,
  EditInvitationInput,
} from "@/schemas/invitation-api";

type SupabaseClient = Awaited<
  ReturnType<typeof createClient>
>;

const EVENT_FIELDS =
  "id,owner_id,template_version_id,category,title,host_name,event_date,event_time,venue,address,description,map_url,status,language,timezone,created_at,updated_at";

// ============================================
// 1. CREATE INVITATION
// ============================================

export async function createInvitation(
  supabase: SupabaseClient,
  input: CreateInvitationInput
) {
  const { data, error } = await supabase.rpc(
    "save_new_invitation",
    {
      p_template_slug: input.templateId,
      p_draft_id: input.requestId,
      p_details: input.details as Json,
      p_design: input.design as Json,
    }
  );

  if (error) {
    throw error;
  }

  return data;
}

// ============================================
// 2. GET ALL INVITATIONS
// ============================================

export async function getInvitations(
  supabase: SupabaseClient,
  userId: string,
  cursor?: { updatedAt: string; id: string }
) {
  const query = supabase
    .from("events")
    .select(EVENT_FIELDS)
    .eq("owner_id", userId)
    .order("updated_at", {
      ascending: false,
    })
    .order("id", { ascending: false })
    .limit(100);
  if (cursor) {
    query.lte("updated_at", cursor.updatedAt).or(`updated_at.lt.${cursor.updatedAt},and(updated_at.eq.${cursor.updatedAt},id.lt.${cursor.id})`);
  }
  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return data ?? [];
}

// ============================================
// 3. GET INVITATION DETAILS
// ============================================

export async function getInvitationById(
  supabase: SupabaseClient,
  id: string,
  userId: string
) {
  const {
    data: event,
    error: eventError,
  } = await supabase
    .from("events")
    .select(EVENT_FIELDS)
    .eq("id", id)
    .eq("owner_id", userId)
    .maybeSingle();

  if (eventError) {
    throw eventError;
  }

  if (!event) {
    return null;
  }

  const [
    versionResult,
    sessionsResult,
    templateVersionResult,
  ] = await Promise.all([
    supabase
      .from("invitation_versions")
      .select(
        "id,version,status,content,design,created_at"
      )
      .eq("event_id", event.id)
      .eq("status", "draft")
      .order("version", {
        ascending: false,
      })
      .limit(1)
      .maybeSingle(),

    supabase
      .from("event_sessions")
      .select("*")
      .eq("event_id", event.id)
      .order("sort_order", {
        ascending: true,
      }),

    supabase
      .from("template_versions")
      .select("template_id")
      .eq("id", event.template_version_id)
      .maybeSingle(),
  ]);

  if (versionResult.error) {
    throw versionResult.error;
  }

  if (sessionsResult.error) {
    throw sessionsResult.error;
  }

  if (templateVersionResult.error) {
    throw templateVersionResult.error;
  }

  let template: {
    id: string;
    slug: string;
    name: string;
    category: string;
  } | null = null;

  if (templateVersionResult.data?.template_id) {
    const {
      data: templateData,
      error: templateError,
    } = await supabase
      .from("templates")
      .select("id,slug,name,category")
      .eq(
        "id",
        templateVersionResult.data.template_id
      )
      .maybeSingle();

    if (templateError) {
      throw templateError;
    }

    template = templateData;
  }

  const { data: current, error: revisionError } = await supabase.from("events")
    .select("updated_at").eq("id", id).eq("owner_id", userId).maybeSingle();
  if (revisionError) throw revisionError;
  if (!current) return null;
  if (current.updated_at !== event.updated_at) throw { code: "40001" };

  return {
    ...event,
    template,
    invitationVersion: versionResult.data ?? null,
    sessions: sessionsResult.data ?? [],
  };
}

// ============================================
// 4. UPDATE INVITATION
// ============================================

export async function updateInvitation(
  supabase: SupabaseClient,
  id: string,
  input: EditInvitationInput & { expectedUpdatedAt: string }
) {
  const { data, error } = await supabase.rpc(
    "update_invitation_draft",
    {
      p_event_id: id,
      p_expected_updated_at: input.expectedUpdatedAt,
      p_details: input.details as Json,
      p_design: input.design as Json,
    }
  );

  if (error) {
    throw error;
  }

  return data;
}

// ============================================
// 5. DELETE INVITATION
// ============================================

export async function deleteInvitation(
  supabase: SupabaseClient,
  id: string
) {
  const { data, error } = await supabase.rpc(
    "delete_invitation_draft",
    {
      p_event_id: id,
    }
  );

  if (error) {
    throw error;
  }

  return data;
}
// ============================================
// 6. DUPLICATE INVITATION
// ============================================

export async function duplicateInvitation(
  supabase: SupabaseClient,
  id: string
) {
  const { data, error } = await supabase.rpc(
    "duplicate_invitation_draft",
    {
      p_event_id: id,
    }
  );

  if (error) {
    throw error;
  }

  return data;
}

// ============================================
// 7. ARCHIVE INVITATION
// ============================================

export async function archiveInvitation(
  supabase: SupabaseClient,
  id: string
) {
  const { data, error } = await supabase.rpc(
    "archive_invitation",
    {
      p_event_id: id,
    }
  );

  if (error) {
    throw error;
  }

  return data;
}

// ============================================
// 8. RESTORE INVITATION
// ============================================

export async function restoreInvitation(
  supabase: SupabaseClient,
  id: string
) {
  const { data, error } = await supabase.rpc(
    "restore_invitation",
    {
      p_event_id: id,
    }
  );

  if (error) {
    throw error;
  }

  return data;
}
