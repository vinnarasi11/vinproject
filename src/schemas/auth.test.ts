import { describe, expect, it } from "vitest";
import { customerLoginSchema, customerPhoneSchema, mobileOtpSchema, passwordChangeSchema, passwordResetSchema, profileSchema, registrationSchema } from "./auth";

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

  it.each(["98765 43210", "09876543210", "919876543210", "+91 98765 43210", "00919876543210"])(
    "normalizes %s consistently for registration and sign-in", (mobile) => {
      const phone = { countryCode: "+91", mobile };
      expect(registrationSchema.parse({ ...registration, phone }).phone).toBe("+919876543210");
      expect(customerLoginSchema.parse({ phone, password: "Legacy password" }).phone).toBe("+919876543210");
    },
  );

  it.each([
    ["+91", "+1 202 555 0100", "+12025550100"],
    ["+91", "0044 7400 123456", "+447400123456"],
    ["", "+61 412 345 678", "+61412345678"],
  ])("uses the explicit international prefix with a country code field of %s", (countryCode, mobile, normalized) => {
    const phone = { countryCode, mobile };
    expect(registrationSchema.parse({ ...registration, phone }).phone).toBe(normalized);
    expect(customerLoginSchema.parse({ phone, password: "ExistingPassword9" }).phone).toBe(normalized);
  });

  it("rejects duplicated prefixes and local numbers without a country code", () => {
    expect(customerPhoneSchema.safeParse({ countryCode: "+91", mobile: "+91919876543210" }).success).toBe(false);
    expect(customerPhoneSchema.safeParse({ countryCode: "", mobile: "2025550100" }).success).toBe(false);
  });

  it("requires six OTP digits and strong matching recovery passwords", () => {
    expect(mobileOtpSchema.parse("001234")).toBe("001234");
    expect(mobileOtpSchema.safeParse("12345").success).toBe(false);
    expect(passwordResetSchema.safeParse({ password: "lowercase1", confirmPassword: "lowercase1" }).success).toBe(false);
    expect(passwordResetSchema.safeParse({ password: "NewPassword9", confirmPassword: "different" }).success).toBe(false);
    expect(passwordResetSchema.safeParse({ password: "NewPassword9", confirmPassword: "NewPassword9" }).success).toBe(true);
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
