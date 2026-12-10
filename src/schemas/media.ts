
import { z } from "zod";

export const mediaPurposeSchema = z.enum([
  "cover",
  "background",
  "gallery",
]);

export const mediaIdSchema = z.uuid();

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

// Keep uploads below Vercel's request body limit.
export const MAX_UPLOAD_SIZE = 4 * 1024 * 1024;

export function validateImageFile(file: File) {
  if (file.size === 0) {
    throw new Error("The selected image is empty.");
  }

  if (file.size > MAX_UPLOAD_SIZE) {
    throw new Error(
      "Image size must not exceed 4 MB."
    );
  }

  const allowed = ALLOWED_IMAGE_TYPES.some(
    (type) => type === file.type
  );

  if (!allowed) {
    throw new Error(
      "Only JPEG, PNG and WebP images are supported."
    );
  }
}
