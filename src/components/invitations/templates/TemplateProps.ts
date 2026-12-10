import type {
  EventDetails,
  InvitationDesign,
} from "@/types/invitation";

export interface TemplateProps {
  details: EventDetails;
  design: InvitationDesign;
}