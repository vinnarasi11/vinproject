import { z } from "zod";

export const rsvpSchema = z
  .object({
    guestName: z
      .string()
      .trim()
      .min(2, "Please enter your name")
      .max(100),

    phone: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === "" ||
          /^[6-9]\d{9}$/.test(value),
        "Enter a valid 10-digit mobile number"
      ),

    status: z.enum([
      "attending",
      "maybe",
      "declined",
    ]),

    guestCount: z
      .number()
      .int()
      .min(0)
      .max(10),

    message: z
      .string()
      .trim()
      .max(500),

    reminderConsent: z.boolean(),
  })
  .superRefine((data, context) => {
    if (
      data.status === "attending" &&
      data.guestCount < 1
    ) {
      context.addIssue({
        code: "custom",
        path: ["guestCount"],
        message: "Select at least one attendee",
      });
    }

    if (
      data.status === "declined" &&
      data.guestCount !== 0
    ) {
      context.addIssue({
        code: "custom",
        path: ["guestCount"],
        message: "Declined responses must have zero attendees",
      });
    }

    if (
      data.reminderConsent &&
      !data.phone
    ) {
      context.addIssue({
        code: "custom",
        path: ["phone"],
        message:
          "A phone number is required for reminders",
      });
    }
  });

export type RSVPFormData = z.infer<
  typeof rsvpSchema
>;