import { z } from "zod";
import { newPasswordSchema, phoneSchema } from "./phone";

export const customerNameSchema = z.string().trim().min(1, "Enter your full name.").max(100);
export const contactEmailSchema = z.string().trim().max(254).pipe(z.union([z.literal(""), z.email()]));
export const languageSchema = z.enum(["en", "ta"]);

const contactFields = {
  name: customerNameSchema,
  email: contactEmailSchema,
};

export const profileSchema = z.object({ ...contactFields, language: languageSchema });

export const customerPhoneSchema = z.object({
  countryCode: z.string().trim().regex(/^\+[1-9]\d{0,2}$/, "Enter a country code such as +91."),
  mobile: z.string().trim().regex(/^\d[\d ()-]*$/, "Enter a valid mobile number."),
}).transform(({ countryCode, mobile }) => countryCode + mobile.replace(/[\s()-]/g, ""))
  .pipe(phoneSchema);

const passwordConfirmation = {
  password: newPasswordSchema,
  confirmPassword: z.string(),
};

export const registrationSchema = z.object({
  ...contactFields,
  phone: customerPhoneSchema,
  ...passwordConfirmation,
}).refine((value) => value.password === value.confirmPassword, {
  path: ["confirmPassword"], message: "Passwords do not match.",
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  ...passwordConfirmation,
}).refine((value) => value.password === value.confirmPassword, {
  path: ["confirmPassword"], message: "Passwords do not match.",
});
