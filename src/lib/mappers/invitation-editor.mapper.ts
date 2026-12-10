import type {
  InvitationDetail,
} from "@/services/invitation.service";

import type {
  EventDetails,
  InvitationDesign,
} from "@/types/invitation";

import {
  defaultEventDetails,
  defaultInvitationDesign,
} from "@/types/invitation";

import {
  invitationDraftDetailsSchema,
  invitationDesignSchema,
} from "@/schemas/invitation-api";

export interface InvitationEditorData {
  id: string;
  templateId: string;
  details: EventDetails;
  design: InvitationDesign;
  createdAt: string;
  updatedAt: string;
}

export function mapInvitationToEditor(
  invitation: InvitationDetail
): InvitationEditorData {
  if (invitation.status === "archived") {
    throw new Error(
      "Restore the archived invitation before editing."
    );
  }

  if (!invitation.template?.slug) {
    throw new Error(
      "The invitation template could not be found."
    );
  }

  if (!invitation.invitationVersion) {
    throw new Error(
      "The invitation draft version could not be found."
    );
  }

  const contentResult =
    invitationDraftDetailsSchema.safeParse(
      invitation.invitationVersion.content
    );

  if (!contentResult.success) {
    throw new Error(
      "The saved invitation details are invalid."
    );
  }

  const designResult =
    invitationDesignSchema.safeParse(
      invitation.invitationVersion.design
    );

  if (!designResult.success) {
    throw new Error(
      "The saved invitation design is invalid."
    );
  }

  const details: EventDetails = {
    ...defaultEventDetails,
    ...contentResult.data,
    time: contentResult.data.time.slice(0, 5),
    agenda: contentResult.data.agenda ?? [],
  };

  const design: InvitationDesign = {
    ...defaultInvitationDesign,
    ...designResult.data,
  };

  return {
    id: invitation.id,
    templateId: invitation.template.slug,
    details,
    design,
    createdAt: invitation.created_at,
    updatedAt: invitation.updated_at,
  };
}