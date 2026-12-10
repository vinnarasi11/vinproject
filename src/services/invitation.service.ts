import type {
  CreateInvitationInput,
  EditInvitationInput,
} from "@/schemas/invitation-api";

import type { ApiResponse } from "@/types/api";

import type {
  EventRow,
  EventSessionRow,
} from "@/types/database-models";

import type { Json } from "@/types/database";

export type InvitationSummary = Omit<
  EventRow,
  | "pin_hash"
  | "public_token"
  | "published_at"
  | "published_version_id"
>;

export interface InvitationDetail
  extends InvitationSummary {
  template: {
    id: string;
    slug: string;
    name: string;
    category: string;
  } | null;

  invitationVersion: {
    id: string;
    version: number;
    status: string;
    content: Json;
    design: Json;
    created_at: string;
  } | null;

  sessions: EventSessionRow[];
}

interface SaveInvitationResult {
  id: string;
  updatedAt: string;
}

interface DeleteInvitationResult {
  id: string;
  deleted: boolean;
}

async function apiRequest<T>(
  url: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, {
      ...options,
      credentials: "same-origin",
      cache: "no-store",
    });

    const result: ApiResponse<T> =
      await response.json();

    return result;
  } catch (error) {
    console.error(
      "Invitation service error:",
      error
    );

    return {
      success: false,
      message: "Unable to connect to the server.",
      code: "NETWORK_ERROR",
    };
  }
}

export async function createInvitation(
  input: CreateInvitationInput
) {
  return apiRequest<SaveInvitationResult>(
    "/api/invitations",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    }
  );
}

export async function getInvitations() {
  const invitations = new Map<string, InvitationSummary>();
  let query = "";
  while (true) {
    const response = await apiRequest<InvitationSummary[]>(`/api/invitations${query}`);
    if (!response.success) return response;
    for (const row of response.data) invitations.set(row.id, row);
    const last = response.data.at(-1);
    if (response.data.length < 100 || !last) return { ...response, data: [...invitations.values()] };
    query = `?${new URLSearchParams({ after: last.updated_at.replace(/\+00:00$/, "Z"), afterId: last.id })}`;
  }
}

export async function getInvitationById(
  id: string
) {
  return apiRequest<InvitationDetail>(
    `/api/invitations/${encodeURIComponent(id)}`
  );
}

export async function updateInvitation(
  id: string,
  input: EditInvitationInput & { expectedUpdatedAt: string }
) {
  return apiRequest<SaveInvitationResult>(
    `/api/invitations/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    }
  );
}

export async function deleteInvitation(
  id: string
) {
  return apiRequest<DeleteInvitationResult>(
    `/api/invitations/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );
}
// ============================================
// INVITATION ACTION RESPONSE
// ============================================

export interface InvitationActionResult {
  id: string;
  status: "draft" | "archived";
}

// ============================================
// DUPLICATE INVITATION
// ============================================

export async function duplicateInvitation(
  id: string
) {
  return apiRequest<InvitationActionResult>(
    `/api/invitations/${encodeURIComponent(id)}/duplicate`,
    {
      method: "POST",
    }
  );
}

// ============================================
// ARCHIVE INVITATION
// ============================================

export async function archiveInvitation(
  id: string
) {
  return apiRequest<InvitationActionResult>(
    `/api/invitations/${encodeURIComponent(id)}/archive`,
    {
      method: "POST",
    }
  );
}

// ============================================
// RESTORE INVITATION
// ============================================

export async function restoreInvitation(
  id: string
) {
  return apiRequest<InvitationActionResult>(
    `/api/invitations/${encodeURIComponent(id)}/restore`,
    {
      method: "POST",
    }
  );
}
export function setInvitationPublication(id: string, publish: boolean) {
  return apiRequest<{ id: string }>(`/api/invitations/${encodeURIComponent(id)}/publication`, {
    method: publish ? "POST" : "DELETE",
  });
}

export function getInvitationShareLink(id: string) {
  return apiRequest<{ path: string }>(`/api/invitations/${encodeURIComponent(id)}/publication`);
}
export function updateInvitationSharing(id: string, change: { action: "rotate" } | { action: "pin"; pin: string | null }) {
  return apiRequest<{ path?: string }>(`/api/invitations/${encodeURIComponent(id)}/publication`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(change),
  });
}
