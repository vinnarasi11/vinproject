"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { EventCategory } from "@/types/template";
import type { InvitationStatus } from "@/types/invitation";
import type { RSVP } from "@/types/rsvp";
import type { AuditLog } from "@/types/admin";
import type { Reminder } from "@/types/reminder";

interface WorkspaceRecords {
  invitations: {
    id: string;
    ownerId: string;
    category: EventCategory;
    status: InvitationStatus;
    createdAt: string;
    updatedAt: string;
    templateId: string;
    details: { title: string; hostName: string; date: string; time: string; venue: string };
    design: { backgroundColor: string | null; primaryColor: string | null };
  }[];
  responses: RSVP[];
  reminders: Reminder[];
  auditLogs: AuditLog[];
}

const empty: WorkspaceRecords = { invitations: [], responses: [], reminders: [], auditLogs: [] };

export function useWorkspaceRecords(admin = false) {
  const [records, setRecords] = useState(empty);

  const refresh = useCallback(async () => {
    const { data, error } = await createClient().rpc("get_workspace_records", { p_admin: admin });
    if (error) {
      toast.error("Unable to load workspace records.");
      return;
    }
    setRecords(data as WorkspaceRecords);
  }, [admin]);

  useEffect(() => {
    const timer = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  return { ...records, refresh };
}
