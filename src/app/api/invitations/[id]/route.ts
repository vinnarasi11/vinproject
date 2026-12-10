
import { z } from "zod";
import { drainInvitationMediaCleanup } from "@/lib/storage/media-cleanup";
import { createClient } from "@/lib/supabase/server";

import {
  successResponse,
  unauthorizedResponse,
  notFoundResponse,
  errorResponse,
  internalErrorResponse,
} from "@/lib/api/response";

import {
  invitationIdSchema,
  editInvitationSchema,
} from "@/schemas/invitation-api";

import {
  getInvitationById,
  updateInvitation,
  deleteInvitation,
} from "@/lib/repositories/invitation.repository";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

// ==============================================
// COMMON DATABASE ERROR HANDLER
// ==============================================

function handleDatabaseError(error: unknown) {
  const dbError = error as {
    code?: string;
    message?: string;
  };

  switch (dbError?.code) {
    case "40001":
      return errorResponse("This draft changed in another session. Reopen it to load the latest version.", 409, "EDIT_CONFLICT");

    case "P0002":
      return errorResponse(
        "Invitation not found or cannot be modified.",
        404,
        "NOT_FOUND"
      );

    case "42501":
      return errorResponse(
        "You do not have permission to perform this operation.",
        403,
        "FORBIDDEN"
      );

    case "23503":
      return errorResponse(
        "Related database records prevent this operation.",
        409,
        "RELATED_RECORDS"
      );

    case "23514":
    case "22023":
    case "22007":
    case "22008":
    case "22P02":
      return errorResponse(
        "Invalid invitation data.",
        400,
        "INVALID_DATA"
      );

    default:
      return internalErrorResponse();
  }
}

// ==============================================
// GET — RETRIEVE INVITATION DETAILS
// ==============================================

export async function GET(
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

    const invitation = await getInvitationById(
      supabase,
      id,
      user.id
    );

    if (!invitation) {
      return notFoundResponse();
    }

    return successResponse(
      invitation,
      "Invitation retrieved successfully."
    );
  } catch (error) {
    console.error("GET invitation error:", error);

    return handleDatabaseError(error);
  }
}

// ==============================================
// PATCH — UPDATE INVITATION
// ==============================================

export async function PATCH(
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

    // Parse request body
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse(
        "Invalid JSON request.",
        400,
        "INVALID_JSON"
      );
    }

    // Validate invitation data
    const result = editInvitationSchema.extend({
      expectedUpdatedAt: z.iso.datetime({ offset: true }),
    }).safeParse(body);

    if (!result.success) {
      return errorResponse(
        result.error.issues
          .map((issue) => issue.message)
          .join(", "),
        400,
        "VALIDATION_ERROR"
      );
    }

    // Update invitation through Supabase RPC
    const updatedAt = await updateInvitation(
      supabase,
      id,
      result.data
    );

    await drainInvitationMediaCleanup();

    return successResponse(
      {
        id,
        updatedAt,
      },
      "Invitation updated successfully."
    );
  } catch (error) {
    console.error("PATCH invitation error:", error);

    return handleDatabaseError(error);
  }
}

// ==============================================
// DELETE — DELETE DRAFT INVITATION
// ==============================================

export async function DELETE(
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

    // Verify invitation ownership
    const invitation = await getInvitationById(
      supabase,
      id,
      user.id
    );

    if (!invitation) {
      return notFoundResponse();
    }

    if (invitation.status === "published") {
      return errorResponse(
        "Unpublish or archive the invitation before deleting it.",
        409,
        "INVALID_STATUS"
      );
    }

    // Delete invitation through Supabase RPC
    const deletedId = await deleteInvitation(
      supabase,
      id
    );
    await drainInvitationMediaCleanup();

    return successResponse(
      {
        id: deletedId,
        deleted: true,
      },
      "Invitation deleted successfully."
    );
  } catch (error) {
    console.error("DELETE invitation error:", error);

    return handleDatabaseError(error);
  }
}
