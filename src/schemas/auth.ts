import { z } from "zod";
import { newPasswordSchema } from "./phone";

export const customerNameSchema = z.string().trim().min(1, "Enter your full name.").max(100);
export const contactEmailSchema = z.string().trim().max(254).pipe(z.union([z.literal(""), z.email()]));
export const languageSchema = z.enum(["en", "ta"]);

const contactFields = {
  name: customerNameSchema,
  email: contactEmailSchema,
};

export const profileSchema = z.object({ ...contactFields, language: languageSchema });

export const customerEmailSchema = z.string().trim().toLowerCase().max(254)
  .pipe(z.email("Enter a valid email address."));

export const customerLoginSchema = z.object({
  email: customerEmailSchema,
  password: z.string().min(1, "Enter your password.").max(1024),
});

const customerPasswordSchema = newPasswordSchema
  .refine((password) => /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password),
    "Use uppercase and lowercase letters and a number.");

const passwordConfirmation = {
  password: newPasswordSchema,
  confirmPassword: z.string(),
};

export const registrationSchema = z.object({
  name: customerNameSchema,
  email: customerEmailSchema,
  password: customerPasswordSchema,
  confirmPassword: passwordConfirmation.confirmPassword,
}).refine((value) => value.password === value.confirmPassword, {
  path: ["confirmPassword"], message: "Passwords do not match.",
});

export const passwordResetSchema = z.object({
  password: customerPasswordSchema,
  confirmPassword: passwordConfirmation.confirmPassword,
}).refine((value) => value.password === value.confirmPassword, {
  path: ["confirmPassword"], message: "Passwords do not match.",
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  ...passwordConfirmation,
}).refine((value) => value.password === value.confirmPassword, {
  path: ["confirmPassword"], message: "Passwords do not match.",
});
