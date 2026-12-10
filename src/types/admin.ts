export type AdminRole =
  | "super_admin"
  | "moderator"
  | "analyst";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
}

export type AdminSection =
  | "overview"
  | "analytics"
  | "users"
  | "invitations"
  | "templates"
  | "guests"
  | "reminders"
  | "audit";

export interface AuditLog {
  id: string;
  adminId: string;
  action: string;
  target: string;
  description: string;
  createdAt: string;
}

export interface AdminAuthResponse {
  success: boolean;
  message: string;
  user?: AdminUser;
}