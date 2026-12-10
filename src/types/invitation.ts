import type { EventCategory } from "@/types/template";

export type InvitationStatus =
  | "draft"
  | "published"
  | "archived";

export type AnimationType =
  | "none"
  | "fade"
  | "slide"
  | "zoom";

export interface AgendaItem {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  description: string;
}

export interface EventDetails {
  title: string;
  hostName: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  description: string;
  mapUrl: string;
  agenda?: AgendaItem[];
}

export interface InvitationDesign {
  backgroundColor: string;
  primaryColor: string;
  textColor: string;
  fontFamily: "serif" | "sans-serif";
  welcomeMessage: string;

  coverMediaId?: string;
  backgroundMediaId?: string;
  galleryMediaIds?: string[];
  galleryImages?: string[];
  coverImage?: string;
  backgroundImage?: string;
  animation?: AnimationType;
  showCountdown?: boolean;
}

export interface Invitation {
  id: string;
  ownerId: string;
  templateId: string;
  category: EventCategory;
  status: InvitationStatus;
  details: EventDetails;
  design: InvitationDesign;
  createdAt: string;
  updatedAt: string;
}

export const defaultEventDetails: EventDetails = {
  title: "",
  hostName: "",
  date: "",
  time: "",
  venue: "",
  address: "",
  description: "",
  mapUrl: "",
  agenda: [],
};

export const defaultInvitationDesign: InvitationDesign = {
  backgroundColor: "#EDE9FE",
  primaryColor: "#7C3AED",
  textColor: "#4C1D95",
  fontFamily: "serif",
  welcomeMessage: "You are warmly invited!",
  coverImage: "",
  backgroundImage: "",
  animation: "fade",
  showCountdown: true,
};