export type RSVPStatus =
  | "attending"
  | "maybe"
  | "declined";

export interface RSVP {
  id: string;

  invitationId: string;

  guestName: string;

  phone: string;

  status: RSVPStatus;

  guestCount: number;

  message: string;

  reminderConsent: boolean;

  createdAt: string;

  updatedAt: string;
}

export interface RSVPStatistics {
  totalResponses: number;

  attending: number;

  maybe: number;

  declined: number;

  totalGuests: number;
}