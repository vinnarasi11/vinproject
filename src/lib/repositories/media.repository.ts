
import "server-only";

import { createClient } from "@/lib/supabase/server";

import {
  MEDIA_BUCKET,
  SIGNED_URL_EXPIRY,
} from "@/lib/storage/invitation-storage";

import type {
  MediaPurpose,
  InvitationMedia,
} from "@/types/media";

import type {
  TablesInsert,
  Tables,
} from "@/types/database";

type SupabaseClient = Awaited<
  ReturnType<typeof createClient>
>;

type MediaRow = Tables<"media_assets">;

// ==========================================
// VERIFY INVITATION OWNERSHIP
// ==========================================

export async function getOwnedEvent(
  supabase: SupabaseClient,
  eventId: string,
  userId: string
) {
  const { data, error } = await supabase
    .from("events")
    .select(`
      id,
      owner_id,
      status,
      published_at,
      published_version_id
    `)
    .eq("id", eventId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

// ==========================================
// MAP MEDIA RESPONSE
// ==========================================

export async function mapMedia(
  supabase: SupabaseClient,
  row: MediaRow
): Promise<InvitationMedia> {
  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(
      row.storage_path,
      SIGNED_URL_EXPIRY
    );

  if (error) {
    console.error(
      "Media signed URL error:",
      error.message
    );
  }

  return describeMedia(row, data?.signedUrl ?? null);
}

function describeMedia(row: MediaRow, previewUrl: string | null): InvitationMedia {
  return {
    id: row.id,
    eventId: row.event_id,
    fileName: row.file_name,
    fileSize: row.file_size ?? 0,
    mimeType: row.mime_type ?? "image/webp",
    purpose: row.purpose as MediaPurpose,
    storagePath: row.storage_path,
    previewUrl,
    createdAt: row.created_at,
  };
}

// ==========================================
// CREATE MEDIA RECORD
// ==========================================

export async function createMediaRecord(
  supabase: SupabaseClient,
  input: TablesInsert<"media_assets">
) {
  const { data, error } = await supabase
    .from("media_assets")
    .insert(input)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapMedia(supabase, data);
}

// ==========================================
// LIST INVITATION MEDIA
// ==========================================

export async function getInvitationMedia(
  supabase: SupabaseClient,
  eventId: string
) {
  const { data, error } = await supabase
    .from("media_assets")
    .select("*")
    .eq("event_id", eventId)
    .eq("bucket_name", MEDIA_BUCKET)
    .eq("media_type", "image")
    .in("purpose", [
      "cover",
      "background",
      "gallery",
    ])
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    throw error;
  }

  const rows = data ?? [];
  if (!rows.length) return [];
  const { data: signed, error: signingError } = await supabase.storage
    .from(MEDIA_BUCKET).createSignedUrls(rows.map((row) => row.storage_path), SIGNED_URL_EXPIRY);
  if (signingError) throw signingError;
  const urls = new Map(signed.map((item) => [item.path, item.signedUrl]));
  return rows.map((row) => describeMedia(row, urls.get(row.storage_path) ?? null));
}
