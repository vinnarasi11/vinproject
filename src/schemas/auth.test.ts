import { describe, expect, it } from "vitest";
import { customerPhoneSchema, passwordChangeSchema, profileSchema, registrationSchema } from "./auth";

const registration = {
  name: "  Vinnarasi ", email: "", phone: { countryCode: "+91", mobile: "98765 43210" },
  password: "SamplePassword9", confirmPassword: "SamplePassword9",
};

describe("customer account validation", () => {
  it("normalizes the mobile number and trims the full name", () => {
    const { phone, name, email } = registrationSchema.parse(registration);
    expect({ phone, name, email }).toEqual({ phone: "+919876543210", name: "Vinnarasi", email: "" });
  });

  it("rejects malformed numbers and mismatched passwords", () => {
    expect(customerPhoneSchema.safeParse({ countryCode: "+0", mobile: "9876543210" }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...registration, confirmPassword: "different" }).success).toBe(false);
  });

  it("validates optional contact details and customer language", () => {
    expect(profileSchema.safeParse({ name: "Vinnarasi", email: "not-an-email", language: "ta" }).success).toBe(false);
    expect(profileSchema.safeParse({ name: "Vinnarasi", email: "", language: "ta" }).success).toBe(true);
  });

  it("requires the current password for a password change", () => {
    expect(passwordChangeSchema.safeParse({ currentPassword: "", ...registration }).success).toBe(false);
    expect(passwordChangeSchema.safeParse({ currentPassword: "Previous9", ...registration }).success).toBe(true);
  });
});
