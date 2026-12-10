import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  internalErrorResponse,
} from "@/lib/api/response";

import {
  createInvitationSchema,
} from "@/schemas/invitation-api";

import {
  createInvitation,
  getInvitations,
} from "@/lib/repositories/invitation.repository";

// GET: Retrieve customer invitations

export async function GET(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    const params = new URL(request.url).searchParams;
    const after = params.get("after");
    const afterId = params.get("afterId");
    const cursor = after === null && afterId === null ? undefined : { updatedAt: after, id: afterId };
    const parsed = z.object({ updatedAt: z.iso.datetime(), id: z.uuid() }).optional().safeParse(cursor);
    if (!parsed.success) return errorResponse("Invalid invitation cursor.", 400);
    const invitations = await getInvitations(supabase, user.id, parsed.data);

    return successResponse(
      invitations,
      "Invitations retrieved successfully."
    );
  } catch (error) {
    console.error("GET invitations error:", error);

    return internalErrorResponse();
  }
}

// POST: Create a new invitation draft

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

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

    const result =
      createInvitationSchema.safeParse(body);

    if (!result.success) {
      return errorResponse(
        result.error.issues
          .map((issue) => issue.message)
          .join(", "),
        400,
        "VALIDATION_ERROR"
      );
    }

    // Current database function supports English only
    if (result.data.language !== "en") {
      return errorResponse(
        "Tamil database support is not enabled yet.",
        400,
        "LANGUAGE_NOT_SUPPORTED"
      );
    }

    const created = await createInvitation(supabase, result.data);

    return successResponse(
      created,
      "Invitation created successfully.",
      201
    );
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "40001") return errorResponse("This draft changed in another session. Reopen it to load the latest version.", 409, "EDIT_CONFLICT");
    if (["22023", "22007", "22008", "22P02", "23514"].includes(code ?? "")) return errorResponse("Invalid invitation data or unavailable template.", 400, "INVALID_DATA");
    console.error("POST invitation error:", error);

    return internalErrorResponse();
  }
}