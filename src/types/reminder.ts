export type ReminderStatus =
  | "scheduled"
  | "cancelled";

export type ReminderChannel =
  | "sms"
  | "whatsapp";

export interface Reminder {
  id: string;
  ownerId: string;
  invitationId: string;
  title: string;
  message: string;
  scheduledAt: string;
  channel: ReminderChannel;
  status: ReminderStatus;
  createdAt: string;
  updatedAt: string;
}