
import type {
  ApiResponse,
} from "@/types/api";

import type {
  InvitationMedia,
  MediaPurpose,
} from "@/types/media";

// ==========================================
// UPLOAD INVITATION IMAGE
// ==========================================

export async function uploadInvitationImage(
  eventId: string,
  file: File,
  purpose: MediaPurpose
): Promise<ApiResponse<InvitationMedia>> {
  try {
    const formData = new FormData();

    formData.append("file", file);
    formData.append("purpose", purpose);

    const response = await fetch(
      `/api/invitations/${encodeURIComponent(eventId)}/media`,
      {
        method: "POST",
        credentials: "same-origin",
        body: formData,
      }
    );

    return await response.json();

  } catch {
    return {
      success: false,
      message: "Unable to upload image.",
      code: "UPLOAD_ERROR",
    };
  }
}

// ==========================================
// GET INVITATION MEDIA
// ==========================================

export async function getInvitationMedia(
  eventId: string
): Promise<ApiResponse<InvitationMedia[]>> {
  try {
    const response = await fetch(
      `/api/invitations/${encodeURIComponent(eventId)}/media`,
      {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      }
    );

    return await response.json();

  } catch {
    return {
      success: false,
      message: "Unable to retrieve media.",
      code: "NETWORK_ERROR",
    };
  }
}
