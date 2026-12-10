import {
  createInvitationActionHandler,
} from "@/lib/api/invitation-action";

import {
  archiveInvitation,
} from "@/lib/repositories/invitation.repository";

export const POST = createInvitationActionHandler({
  action: archiveInvitation,

  message: "Invitation archived successfully.",

  status: "archived",

  httpStatus: 200,
});