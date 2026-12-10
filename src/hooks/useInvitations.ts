"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import {
  getInvitations,
  duplicateInvitation,
  archiveInvitation,
  restoreInvitation,
  deleteInvitation,
  setInvitationPublication,
} from "@/services/invitation.service";

import { mapInvitations } from "@/lib/mappers/invitation.mapper";
import type { InvitationView } from "@/types/invitation-view";

type InvitationAction =
  | "duplicate"
  | "archive"
  | "restore"
  | "delete"
  | "publish"
  | "unpublish";

export function useInvitations() {
  const [invitations, setInvitations] = useState<
    InvitationView[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [processingId, setProcessingId] = useState<
    string | null
  >(null);

  const [processingAction, setProcessingAction] =
    useState<InvitationAction | null>(null);

  const actionLock = useRef(false);
  const requestId = useRef(0);

  const fetchInvitations = useCallback(async () => {
    const currentRequest = ++requestId.current;

    try {
      setLoading(true);
      setError(null);

      const response = await getInvitations();

      if (currentRequest !== requestId.current) {
        return false;
      }

      if (!response.success) {
        throw new Error(response.message);
      }

      const mapped = mapInvitations(response.data);

      setInvitations(mapped);

      return true;
    } catch (err) {
      if (currentRequest === requestId.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load invitations."
        );
      }

      return false;
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
  const timer = setTimeout(() => {
    void fetchInvitations();
  }, 0);

  return () => {
    clearTimeout(timer);
    requestId.current += 1;
  };
}, [fetchInvitations]);
  const performAction = useCallback(
    async (
      id: string,
      action: InvitationAction
    ) => {
      if (actionLock.current) {
        return {
          success: false,
          message: "Another operation is in progress.",
        };
      }

      actionLock.current = true;

      setProcessingId(id);
      setProcessingAction(action);

      try {
        const response = await (
          action === "duplicate"
            ? duplicateInvitation(id)
            : action === "archive"
              ? archiveInvitation(id)
              : action === "restore"
                ? restoreInvitation(id)
                : action === "delete"
                  ? deleteInvitation(id)
                  : setInvitationPublication(id, action === "publish")
        );

        if (!response.success) {
          throw new Error(response.message);
        }

        const refreshed = await fetchInvitations();

        return {
          success: true,
          message: refreshed
            ? response.message
            : `${response.message} Refresh the invitation list.`,
        };
      } catch (err) {
        return {
          success: false,
          message:
            err instanceof Error
              ? err.message
              : "Invitation operation failed.",
        };
      } finally {
        actionLock.current = false;

        setProcessingId(null);
        setProcessingAction(null);
      }
    },
    [fetchInvitations]
  );

  return {
    invitations,
    loading,
    error,

    processingId,
    processingAction,

    refresh: fetchInvitations,
    publish: (id: string) => performAction(id, "publish"),
    unpublish: (id: string) => performAction(id, "unpublish"),

    duplicate: (id: string) =>
      performAction(id, "duplicate"),

    archive: (id: string) =>
      performAction(id, "archive"),

    restore: (id: string) =>
      performAction(id, "restore"),

    remove: (id: string) =>
      performAction(id, "delete"),
  };
}
