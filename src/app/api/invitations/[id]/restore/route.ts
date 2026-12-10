import {
  createInvitationActionHandler,
} from "@/lib/api/invitation-action";

import {
  restoreInvitation,
} from "@/lib/repositories/invitation.repository";

export const POST = createInvitationActionHandler({
  action: restoreInvitation,

  message: "Invitation restored successfully.",

  status: "draft",

  httpStatus: 200,
});