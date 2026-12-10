import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { errorResponse, notFoundResponse, successResponse, unauthorizedResponse } from "@/lib/api/response";
import { invitationIdSchema } from "@/schemas/invitation-api";
import type { InvitationActionContext } from "@/lib/api/invitation-action";

async function publication(request: Request, { params }: InvitationActionContext) {
  const { id } = await params;
  if (!invitationIdSchema.safeParse(id).success) return notFoundResponse();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return unauthorizedResponse();

  if (request.method === "PATCH") {
    const change = z.discriminatedUnion("action", [
      z.object({ action: z.literal("rotate") }),
      z.object({ action: z.literal("pin"), pin: z.string().regex(/^[0-9]{6,12}$/).nullable() }),
    ]).safeParse(await request.json().catch(() => null));
    if (!change.success) return errorResponse("Use a PIN with 6 to 12 digits.", 400);
    if (change.data.action === "rotate") {
      const { data, error } = await supabase.rpc("rotate_invitation_link", { p_event_id: id });
      if (error) return errorResponse("Unable to replace the public link.");
      return data ? successResponse({ path: "/invite/" + data }) : notFoundResponse();
    }
    const { error } = await supabase.rpc("set_invitation_pin", { p_event_id: id, p_pin: change.data.pin });
    if (error?.code === "P0002") return notFoundResponse();
    if (error) return errorResponse("Unable to change the invitation PIN.");
    return successResponse({ id }, change.data.pin ? "Invitation PIN saved." : "Invitation PIN removed.");
  }

  if (request.method !== "GET") {
    const publish = request.method === "POST";
    const { error } = await supabase.rpc("set_invitation_publication", {
      p_event_id: id,
      p_publish: publish,
    });
    if (error?.code === "P0002") return notFoundResponse();
    if (error?.code === "22023") return errorResponse(error.message, 409, "INVALID_STATUS");
    if (error) return errorResponse("Unable to change publication status.");
    return successResponse({ id }, publish ? "Invitation published." : "Invitation unpublished.");
  }

  const { data: token, error } = await supabase.rpc("get_invitation_share_token", { p_event_id: id });
  if (error) return errorResponse("Unable to load the public link.");
  if (!token) return notFoundResponse();
  return successResponse({ path: "/invite/" + token });
}

export { publication as GET, publication as POST, publication as PATCH, publication as DELETE };
