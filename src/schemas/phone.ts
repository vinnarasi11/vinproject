import { z } from "zod";

export const phoneSchema = z.string()
  .transform((value) => value.trim().replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, "Enter a phone number with its country code."));

export const newPasswordSchema = z.string().min(8, "Use at least 8 characters.")
  .max(72, "Use no more than 72 characters.")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Use a shorter password.");
