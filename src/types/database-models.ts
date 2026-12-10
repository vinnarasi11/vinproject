import type {
  Tables,
  TablesInsert,
  TablesUpdate,
} from "@/types/database";

// Profiles
export type ProfileRow = Tables<"profiles">;
export type ProfileInsert = TablesInsert<"profiles">;
export type ProfileUpdate = TablesUpdate<"profiles">;

// Events
export type EventRow = Tables<"events">;
export type EventInsert = TablesInsert<"events">;
export type EventUpdate = TablesUpdate<"events">;

// Event Sessions
export type EventSessionRow = Tables<"event_sessions">;
export type EventSessionInsert = TablesInsert<"event_sessions">;
export type EventSessionUpdate = TablesUpdate<"event_sessions">;

// Templates
export type TemplateRow = Tables<"templates">;
export type TemplateVersionRow = Tables<"template_versions">;

// Invitation Versions
export type InvitationVersionRow = Tables<"invitation_versions">;
export type InvitationVersionInsert = TablesInsert<"invitation_versions">;
export type InvitationVersionUpdate = TablesUpdate<"invitation_versions">;

// Media
export type MediaAssetRow = Tables<"media_assets">;

// Guests
export type RSVPRow = Tables<"rsvps">;
export type SubscriptionRow = Tables<"notification_subscriptions">;

// Reminders
export type ReminderRuleRow = Tables<"reminder_rules">;
export type NotificationJobRow = Tables<"notification_jobs">;
export type DeliveryAttemptRow = Tables<"delivery_attempts">;

// Administration
export type AdminRoleRow = Tables<"admin_roles">;
export type AuditLogRow = Tables<"audit_logs">;