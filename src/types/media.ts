
export type MediaPurpose =
  | "cover"
  | "background"
  | "gallery";

export type ImageMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export interface InvitationMedia {
  id: string;
  eventId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  purpose: MediaPurpose;
  storagePath: string;
  previewUrl: string | null;
  createdAt: string;
}
