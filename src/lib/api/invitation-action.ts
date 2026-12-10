
import "server-only";

import { createClient } from "@/lib/supabase/server";

import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  internalErrorResponse,
} from "@/lib/api/response";

import {
  invitationIdSchema,
} from "@/schemas/invitation-api";

type SupabaseClient = Awaited<
  ReturnType<typeof createClient>
>;

export interface InvitationActionContext {
  params: Promise<{
    id: string;
  }>;
}

interface InvitationActionOptions {
  action: (
    supabase: SupabaseClient,
    id: string
  ) => Promise<string>;

  message: string;

  status: "draft" | "archived";

  httpStatus?: number;
}

export function createInvitationActionHandler(
  options: InvitationActionOptions
) {
  return async function POST(
    request: Request,
    context: InvitationActionContext
  ) {
    try {
      const { id } = await context.params;

      // Validate invitation ID
      if (!invitationIdSchema.safeParse(id).success) {
        return errorResponse(
          "Invalid invitation ID.",
          400,
          "INVALID_ID"
        );
      }

      const supabase = await createClient();

      // Authenticate customer
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        return unauthorizedResponse();
      }

      // Execute the database operation.
      // Ownership and status are enforced by the RPC.
      const invitationId = await options.action(
        supabase,
        id
      );

      return successResponse(
        {
          id: invitationId,
          status: options.status,
        },
        options.message,
        options.httpStatus ?? 200
      );
    } catch (error) {
      console.error(
        "Invitation action error:",
        error
      );

      const dbError = error as {
        code?: string;
        message?: string;
      };

      switch (dbError?.code) {
        case "P0002":
          return errorResponse(
            "Invitation not found or action not allowed.",
            404,
            "NOT_FOUND"
          );

        case "42501":
          return errorResponse(
            "You do not have permission to perform this action.",
            403,
            "FORBIDDEN"
          );

        case "22023":
          return errorResponse(
            "Invitation or template is unavailable.",
            400,
            "INVALID_ACTION"
          );

        case "23503":
        case "23514":
          return errorResponse(
            "Invitation action conflicts with database constraints.",
            409,
            "CONFLICT"
          );

        default:
          return internalErrorResponse();
      }
    }
  };
}
