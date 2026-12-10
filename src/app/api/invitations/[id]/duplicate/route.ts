import {
  createInvitationActionHandler,
} from "@/lib/api/invitation-action";

import {
  duplicateInvitation,
} from "@/lib/repositories/invitation.repository";

export const POST = createInvitationActionHandler({
  action: duplicateInvitation,

  message: "Invitation duplicated successfully.",

  status: "draft",

  httpStatus: 201,
});