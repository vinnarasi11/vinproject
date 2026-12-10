
import "server-only";

import sharp from "sharp";
import { randomUUID } from "node:crypto";

import type {
  MediaPurpose,
} from "@/types/media";

export const MEDIA_BUCKET = "invitation-media";

export const SIGNED_URL_EXPIRY = 3600;

// ==========================================
// PROCESS IMAGE
// ==========================================

export async function processUploadedImage(
  file: File
) {
  const input = Buffer.from(
    await file.arrayBuffer()
  );

  const image = sharp(input, {
    failOn: "error",
    limitInputPixels: 25000000,
  });

  const metadata = await image.metadata();

  const allowedFormats = [
    "jpeg",
    "png",
    "webp",
  ];

  if (
    !metadata.format ||
    !allowedFormats.includes(metadata.format)
  ) {
    throw new Error(
      "Invalid or unsupported image content."
    );
  }

  if ((metadata.pages ?? 1) > 1) {
    throw new Error(
      "Animated images are not supported yet."
    );
  }

  const buffer = await image
    .rotate()
    .resize({
      width: 1920,
      height: 1920,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({
      quality: 85,
    })
    .toBuffer();

  if (buffer.length > 5 * 1024 * 1024) {
    throw new Error(
      "Processed image exceeds storage limit."
    );
  }

  return {
    buffer,
    mimeType: "image/webp",
    extension: "webp",
    size: buffer.length,
  };
}

// ==========================================
// GENERATE UNIQUE STORAGE PATH
// ==========================================

export function generateStoragePath(
  userId: string,
  eventId: string,
  purpose: MediaPurpose
) {
  return [
    userId,
    eventId,
    purpose,
    `${randomUUID()}.webp`,
  ].join("/");
}
