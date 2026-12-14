import { describe, expect, it } from "vitest";
import {
  customerLoginSchema,
  passwordChangeSchema,
  passwordResetSchema,
  profileSchema,
  registrationSchema,
} from "./auth";

const registration = {
  name: "  Vinnarasi ",
  email: " Customer@Example.com ",
  password: "SamplePassword9",
  confirmPassword: "SamplePassword9",
};

describe("customer account validation", () => {
  it("trims customer names and normalizes email addresses", () => {
    expect(registrationSchema.parse(registration)).toEqual({
      name: "Vinnarasi",
      email: "customer@example.com",
      password: "SamplePassword9",
      confirmPassword: "SamplePassword9",
    });
  });

  it.each([
    ["empty name", { ...registration, name: " " }],
    ["empty email", { ...registration, email: "" }],
    ["invalid email", { ...registration, email: "not-an-email" }],
    ["empty password", { ...registration, password: "", confirmPassword: "" }],
    ["weak password", { ...registration, password: "lowercase9", confirmPassword: "lowercase9" }],
    ["mismatched passwords", { ...registration, confirmPassword: "DifferentPassword9" }],
  ])("rejects %s during registration", (_label, value) => {
    expect(registrationSchema.safeParse(value).success).toBe(false);
  });

  it("validates login email and requires a password", () => {
    expect(customerLoginSchema.parse({ email: " Customer@Example.com ", password: "any-existing-password" }))
      .toEqual({ email: "customer@example.com", password: "any-existing-password" });
    expect(customerLoginSchema.safeParse({ email: "", password: "" }).success).toBe(false);
    expect(customerLoginSchema.safeParse({ email: "bad-email", password: "secret" }).success).toBe(false);
  });

  it("requires strong matching password-reset credentials", () => {
    expect(passwordResetSchema.safeParse({ password: "lowercase1", confirmPassword: "lowercase1" }).success).toBe(false);
    expect(passwordResetSchema.safeParse({ password: "NewPassword9", confirmPassword: "different" }).success).toBe(false);
    expect(passwordResetSchema.safeParse({ password: "NewPassword9", confirmPassword: "NewPassword9" }).success).toBe(true);
  });

  it("validates optional profile contact details and customer language", () => {
    expect(profileSchema.safeParse({ name: "Vinnarasi", email: "not-an-email", language: "ta" }).success).toBe(false);
    expect(profileSchema.safeParse({ name: "Vinnarasi", email: "", language: "ta" }).success).toBe(true);
  });

  it("requires the current password for a password change", () => {
    expect(passwordChangeSchema.safeParse({ currentPassword: "", ...registration }).success).toBe(false);
    expect(passwordChangeSchema.safeParse({ currentPassword: "Previous9", ...registration }).success).toBe(true);
  });
});
