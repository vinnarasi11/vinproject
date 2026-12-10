import { describe, expect, it } from "vitest";
import { canManageAdminRoles, canModerateInvitations, hasPermission, isAdminRole } from "./permissions";

describe("administrator role boundaries", () => {
  it("reserves account, template, audit and role management for super administrators", () => {
    for (const section of ["users", "templates", "audit"] as const) {
      expect(hasPermission("super_admin", section)).toBe(true);
      expect(hasPermission("moderator", section)).toBe(false);
      expect(hasPermission("analyst", section)).toBe(false);
    }
    expect(canManageAdminRoles("moderator")).toBe(false);
    expect(canManageAdminRoles("super_admin")).toBe(true);
  });

  it("gives moderators invitation access and analysts aggregate views", () => {
    expect(canModerateInvitations("moderator")).toBe(true);
    expect(canModerateInvitations("analyst")).toBe(false);
    expect(hasPermission("analyst", "analytics")).toBe(true);
    expect(hasPermission("analyst", "guests")).toBe(false);
    expect(isAdminRole("customer")).toBe(false);
  });
});
