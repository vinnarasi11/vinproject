import { z } from "zod";

// Event categories
export const eventCategorySchema = z.enum([
  "wedding",
  "birthday",
  "engagement",
  "celebration",
]);

// Invitation status
export const invitationStatusSchema = z.enum([
  "draft",
  "published",
  "archived",
]);

// Invitation ID
export const invitationIdSchema = z.uuid();

// Template slug
export const templateSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[a-z0-9-]+$/);

// Date validation
const optionalDateSchema = z.union([
  z.literal(""),
  z.iso.date(),
]);

// Time validation
const optionalTimeSchema = z.union([
  z.literal(""),
  z.string().regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
    "Invalid time format."
  ),
]);

// Map URL validation
const mapUrlSchema = z.union([
  z.literal(""),
  z.url().max(2048).refine(
    (value) => value.startsWith("https://"),
    "Map URL must use HTTPS."
  ),
]);

// Invitation design
export const invitationDesignSchema = z.object({
  backgroundColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/),

  primaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/),

  textColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/),

  fontFamily: z.enum([
    "serif",
    "sans-serif",
  ]),

  welcomeMessage: z.string().max(500),

  coverMediaId: z.uuid().toLowerCase().optional(),

  backgroundMediaId: z.uuid().toLowerCase().optional(),
  galleryMediaIds: z.array(z.uuid().toLowerCase()).max(12).refine((ids) => new Set(ids).size === ids.length).optional(),

  animation: z.enum([
    "none",
    "fade",
    "slide",
    "zoom",
  ]).optional(),

  showCountdown: z.boolean().optional(),
});

// Agenda session
export const invitationAgendaSchema = z.object({
  id: z.uuid(),

  title: z.string().trim().min(2).max(100),

  date: z.iso.date(),

  time: z.string().regex(
    /^([01]\d|2[0-3]):[0-5]\d$/
  ),

  venue: z.string().max(200),

  description: z.string().max(500),
});

// Draft invitation details
export const invitationDraftDetailsSchema = z.object({
  title: z.string().trim().max(100),

  hostName: z.string().trim().max(100),

  date: optionalDateSchema,

  time: optionalTimeSchema,

  venue: z.string().max(200),

  address: z.string().max(500),

  description: z.string().max(1000),

  mapUrl: mapUrlSchema,

  agenda: z
    .array(invitationAgendaSchema.extend({
      title: z.string().trim().max(100),
      date: optionalDateSchema,
      time: optionalTimeSchema,
    }))
    .max(20)
    .optional(),
});

// Create invitation
export const createInvitationSchema = z.object({
  templateId: templateSlugSchema,
  requestId: z.uuid().optional(),

  details: invitationDraftDetailsSchema,

  design: invitationDesignSchema,

  language: z.enum(["en", "ta"]).default("en"),

  timezone: z.literal("Asia/Kolkata")
    .default("Asia/Kolkata"),
}).strict();

// Partial update
export const updateInvitationSchema =
  createInvitationSchema.partial().strict();

// Complete invitation edit
export const editInvitationSchema = z.object({
  details: invitationDraftDetailsSchema,

  design: invitationDesignSchema,
}).strict();

// Type exports
export type CreateInvitationInput = z.infer<
  typeof createInvitationSchema
>;

export type UpdateInvitationInput = z.infer<
  typeof updateInvitationSchema
>;

export type EditInvitationInput = z.infer<
  typeof editInvitationSchema
>;