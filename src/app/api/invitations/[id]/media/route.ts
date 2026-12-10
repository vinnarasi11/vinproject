
import { drainInvitationMediaCleanup } from "@/lib/storage/media-cleanup";
import { createClient } from "@/lib/supabase/server";

import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  notFoundResponse,
  internalErrorResponse,
} from "@/lib/api/response";

import {
  mediaPurposeSchema,
  validateImageFile,
} from "@/schemas/media";

import {
  invitationIdSchema,
} from "@/schemas/invitation-api";

import {
  MEDIA_BUCKET,
  processUploadedImage,
  generateStoragePath,
} from "@/lib/storage/invitation-storage";

import {
  getOwnedEvent,
  createMediaRecord,
  getInvitationMedia,
} from "@/lib/repositories/media.repository";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// ==========================================
// GET INVITATION MEDIA
// ==========================================

export async function GET(
  _request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (!invitationIdSchema.safeParse(id).success) {
      return errorResponse(
        "Invalid invitation ID.",
        400,
        "INVALID_ID"
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    const event = await getOwnedEvent(
      supabase,
      id,
      user.id
    );

    if (!event) {
      return notFoundResponse();
    }

    const media = await getInvitationMedia(
      supabase,
      id
    );

    return successResponse(
      media,
      "Media retrieved successfully."
    );

  } catch (error) {
    console.error(
      "GET invitation media error:",
      error
    );

    return internalErrorResponse();
  }
}

// ==========================================
// POST UPLOAD IMAGE
// ==========================================

export async function POST(
  request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (!invitationIdSchema.safeParse(id).success) {
      return errorResponse(
        "Invalid invitation ID.",
        400,
        "INVALID_ID"
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    // ======================================
    // CHECK OWNERSHIP
    // ======================================

    const event = await getOwnedEvent(
      supabase,
      id,
      user.id
    );

    if (!event) {
      return notFoundResponse();
    }

    if (
      event.status === "archived"
    ) {
      return errorResponse(
        "Restore the archived invitation before uploading images.",
        409,
        "INVALID_INVITATION_STATUS"
      );
    }

    // ======================================
    // READ MULTIPART FORM
    // ======================================

    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return errorResponse(
        "Invalid upload request.",
        400,
        "INVALID_FORM_DATA"
      );
    }

    const file = formData.get("file");

    const purposeResult =
      mediaPurposeSchema.safeParse(
        formData.get("purpose")
      );

    if (!(file instanceof File)) {
      return errorResponse(
        "An image file is required.",
        400,
        "FILE_REQUIRED"
      );
    }

    if (!purposeResult.success) {
      return errorResponse(
        "Invalid media purpose.",
        400,
        "INVALID_PURPOSE"
      );
    }

    // ======================================
    // VALIDATE AND PROCESS IMAGE
    // ======================================

    let processed: Awaited<
      ReturnType<typeof processUploadedImage>
    >;

    try {
      validateImageFile(file);

      processed = await processUploadedImage(file);

    } catch (error) {
      return errorResponse(
        error instanceof Error
          ? error.message
          : "Invalid image.",
        400,
        "INVALID_IMAGE"
      );
    }

    const purpose = purposeResult.data;

    const storagePath = generateStoragePath(
      user.id,
      id,
      purpose
    );

    // ======================================
    // UPLOAD TO PRIVATE STORAGE
    // ======================================

    const { error: uploadError } =
      await supabase.storage
        .from(MEDIA_BUCKET)
        .upload(
          storagePath,
          processed.buffer,
          {
            contentType: processed.mimeType,
            cacheControl: "3600",
            upsert: false,
          }
        );

    if (uploadError) {
      console.error(
        "Storage upload error:",
        uploadError
      );

      return internalErrorResponse();
    }

    // ======================================
    // CREATE DATABASE METADATA
    // ======================================

    const media = await createMediaRecord(
      supabase,
      {
        event_id: id,
        bucket_name: MEDIA_BUCKET,
        file_name: file.name.slice(0, 255),
        file_size: processed.size,
        media_type: "image",
        mime_type: processed.mimeType,
        purpose,
        storage_path: storagePath,
      }
    );

    return successResponse(
      media,
      "Image uploaded successfully.",
      201
    );
  } catch (error) {
    console.error(
      "POST invitation media error:",
      error
    );

    return internalErrorResponse();
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const { id } = await params;
  const mediaId = new URL(request.url).searchParams.get("id");
  if (!invitationIdSchema.safeParse(id).success || !invitationIdSchema.safeParse(mediaId).success) {
    return errorResponse("Invalid invitation or image.", 400);
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return unauthorizedResponse();

  const { error } = await supabase.rpc("remove_invitation_media", { p_event_id: id, p_media_id: mediaId });
  if (error?.code === "P0002") return notFoundResponse();
  if (error?.code === "22023") return errorResponse(error.message, 409);
  if (error) return internalErrorResponse();
  await drainInvitationMediaCleanup();
  return successResponse({ id: mediaId }, "Image removed.");
}
