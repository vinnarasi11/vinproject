import type { EventCategory } from "@/types/template";
import type { InvitationStatus } from "@/types/invitation";

export interface InvitationView {
  id: string;
  ownerId: string;
  templateVersionId: string;

  title: string;
  hostName: string;
  category: EventCategory;
  status: InvitationStatus;

  date: string;
  time: string;
  venue: string;
  address: string;
  description: string;
  mapUrl: string;

  language: string;
  timezone: string;

  createdAt: string;
  updatedAt: string;
}