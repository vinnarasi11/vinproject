import { z } from "zod";

export const agendaItemSchema = z.object({
  id: z.string().min(1),

  title: z
    .string()
    .trim()
    .min(2, "Enter the agenda session name")
    .max(100),

  date: z.iso.date("Select a valid session date"),

  time: z
    .string()
    .regex(
      /^([01]\d|2[0-3]):[0-5]\d$/,
      "Select a valid session time"
    ),

  venue: z.string().max(200),

  description: z.string().max(500),
});

export const eventDetailsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Enter an event name")
    .max(100),

  hostName: z
    .string()
    .trim()
    .min(2, "Enter the host name")
    .max(100),

  date: z.iso.date("Select a valid event date"),

  time: z
    .string()
    .regex(
      /^([01]\d|2[0-3]):[0-5]\d$/,
      "Select a valid event time"
    ),

  venue: z
    .string()
    .trim()
    .min(2, "Enter the event venue")
    .max(200),

  address: z.string().max(500),

  description: z.string().max(1000),

  mapUrl: z.string().refine((value) => {
    if (!value) return true;

    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }, "Enter a valid HTTPS map link"),

  agenda: z
    .array(agendaItemSchema)
    .max(20)
    .optional(),
});

export type EventDetailsForm = z.infer<
  typeof eventDetailsSchema
>;