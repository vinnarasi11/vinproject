export type EventCategory =
  | "wedding"
  | "birthday"
  | "engagement"
  | "celebration";

export interface InvitationTemplate {
  id: string;
  name: string;
  category: EventCategory;
  description: string;
  background: string;
  accent: string;
  sampleTitle: string;
  sampleSubtitle: string;
  version: number;
}