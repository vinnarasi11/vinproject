import type {
  AdminRole,
  AdminSection,
} from "@/types/admin";

export const adminRoles: AdminRole[] = [
  "super_admin",
  "moderator",
  "analyst",
];

export const rolePermissions: Record<
  AdminRole,
  AdminSection[]
> = {
  super_admin: [
    "overview",
    "analytics",
    "users",
    "invitations",
    "templates",
    "guests",
    "reminders",
    "audit",
  ],

  moderator: [
    "overview",
    "analytics",
    "invitations",
    "guests",
  ],

  analyst: [
    "overview",
    "analytics",
  ],
};

export function isAdminRole(
  role: unknown
): role is AdminRole {
  return (
    typeof role === "string" &&
    adminRoles.includes(role as AdminRole)
  );
}

export function hasPermission(
  role: AdminRole,
  section: AdminSection
): boolean {
  return rolePermissions[role]?.includes(section) ?? false;
}

export function canManageTemplates(
  role: AdminRole
): boolean {
  return role === "super_admin";
}

export function canModerateInvitations(
  role: AdminRole
): boolean {
  return (
    role === "super_admin" ||
    role === "moderator"
  );
}

export function canManageAdminRoles(
  role: AdminRole
): boolean {
  return role === "super_admin";
}

export function getRoleLabel(
  role: AdminRole
): string {
  const labels: Record<AdminRole, string> = {
    super_admin: "Super Administrator",
    moderator: "Moderator",
    analyst: "Analyst",
  };

  return labels[role];
}