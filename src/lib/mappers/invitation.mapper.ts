import type { InvitationSummary } from "@/services/invitation.service";
import type { InvitationView } from "@/types/invitation-view";
import type { EventCategory } from "@/types/template";
import type { InvitationStatus } from "@/types/invitation";

function parseCategory(value: string): EventCategory {
  switch (value) {
    case "wedding":
    case "birthday":
    case "engagement":
    case "celebration":
      return value;

    default:
      throw new Error(`Unsupported category: ${value}`);
  }
}

function parseStatus(value: string): InvitationStatus {
  switch (value) {
    case "draft":
    case "published":
    case "archived":
      return value;

    default:
      throw new Error(`Unsupported status: ${value}`);
  }
}

export function mapInvitation(
  row: InvitationSummary
): InvitationView {
  return {
    id: row.id,
    ownerId: row.owner_id,
    templateVersionId: row.template_version_id,

    title: row.title,
    hostName: row.host_name,
    category: parseCategory(row.category),
    status: parseStatus(row.status),

    date: row.event_date ?? "",
    time: row.event_time ?? "",
    venue: row.venue ?? "",
    address: row.address ?? "",
    description: row.description ?? "",
    mapUrl: row.map_url ?? "",

    language: row.language,
    timezone: row.timezone,

    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapInvitations(
  rows: InvitationSummary[]
): InvitationView[] {
  return rows.map(mapInvitation);
}