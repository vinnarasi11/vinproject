
"use client";

import {
  useCallback,
  useRef,
  useState,
} from "react";

import {
  createInvitation,
  getInvitationById,
  updateInvitation,
} from "@/services/invitation.service";

import {
  createInvitationSchema,
  editInvitationSchema,
} from "@/schemas/invitation-api";

import {
  mapInvitationToEditor,
} from "@/lib/mappers/invitation-editor.mapper";

import type {
  EventDetails,
  InvitationDesign,
} from "@/types/invitation";

// ==========================================
// TYPES
// ==========================================

interface DraftPayload {
  templateId: string;
  details: EventDetails;
  design: InvitationDesign;
}

type SaveStatus =
  | "idle"
  | "loading"
  | "saving"
  | "saved"
  | "error";

// ==========================================
// INVITATION DRAFT HOOK
// ==========================================

export function useInvitationDraft() {
  const [invitationId, setInvitationId] =
    useState<string | null>(null);

  const [status, setStatus] =
    useState<SaveStatus>("idle");

  const [error, setError] =
    useState<string | null>(null);

  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [lastSaved, setLastSaved] =
    useState<string | null>(null);

  const invitationIdRef =
    useRef<string | null>(null);

  const templateIdRef =
    useRef<string | null>(null);

  const operationLock = useRef(false);
  const revision = useRef("");
  const pending = useRef<DraftPayload | null>(null);
  const requestId = useRef<string | null>(null);

  // ==========================================
  // LOAD EXISTING DRAFT
  // ==========================================

  const loadDraft = useCallback(
    async (id: string) => {
      if (operationLock.current) {
        return null;
      }

      operationLock.current = true;

      setStatus("loading");
      setError(null);

      try {
        const response =
          await getInvitationById(id);

        if (!response.success) {
          throw new Error(response.message);
        }

        const editorData =
          mapInvitationToEditor(response.data);

        invitationIdRef.current =
          editorData.id;

        templateIdRef.current =
          editorData.templateId;

        setInvitationId(editorData.id);

        revision.current = editorData.updatedAt;
        setLastSaved(revision.current);

        setStatus("saved");

        return editorData;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load invitation.";

        setError(message);
        setStatus("error");

        return null;
      } finally {
        operationLock.current = false;
      }
    },
    []
  );

  // ==========================================
  // CREATE OR UPDATE DRAFT
  // ==========================================

  const saveDraft = useCallback(
    async (latest: DraftPayload) => {
      const payload = pending.current ?? latest;
      if (operationLock.current) {
        return {
          success: false as const,
          message:
            "Another operation is in progress.",
        };
      }

      operationLock.current = true;

      setStatus("saving");
      setError(null);
      setErrorCode(null);

      try {
        let currentId =
          invitationIdRef.current;

        // ==================================
        // CREATE NEW INVITATION
        // ==================================

        if (!currentId) {
          const validation =
            createInvitationSchema.safeParse({
              templateId: payload.templateId,
              requestId: requestId.current ??= crypto.randomUUID(),
              details: payload.details,
              design: payload.design,
              language: "en",
              timezone: "Asia/Kolkata",
            });

          if (!validation.success) {
            throw new Error(
              validation.error.issues[0]
                ?.message ||
                "Invalid invitation data."
            );
          }

          const response =
            await createInvitation(
              validation.data
            );

          if (!response.success) {
            pending.current = response.code === "NETWORK_ERROR" ? payload : null;
            setErrorCode(response.code ?? null);
            throw new Error(response.message);
          }

          currentId = response.data.id;
          revision.current = response.data.updatedAt;

          invitationIdRef.current =
            currentId;

          templateIdRef.current =
            payload.templateId;

          setInvitationId(currentId);
        }

        // ==================================
        // UPDATE EXISTING INVITATION
        // ==================================

        else {
          if (
            templateIdRef.current !==
            payload.templateId
          ) {
            throw new Error(
              "The template cannot be changed after the draft has been created."
            );
          }

          const validation =
            editInvitationSchema.safeParse({
              details: payload.details,
              design: payload.design,
            });

          if (!validation.success) {
            throw new Error(
              validation.error.issues[0]
                ?.message ||
                "Invalid invitation data."
            );
          }

          const response =
            await updateInvitation(currentId, {
              ...validation.data,
              expectedUpdatedAt: revision.current,
            });

          if (!response.success) {
            pending.current = response.code === "NETWORK_ERROR" ? payload : null;
            setErrorCode(response.code ?? null);
            throw new Error(response.message);
          }
          revision.current = response.data.updatedAt;
        }

        setLastSaved(revision.current);

        setStatus("saved");

        return {
          success: true as const,
          id: currentId,
          payload,
          message:
            "Invitation saved successfully.",
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to save invitation.";

        setError(message);
        setStatus("error");

        return {
          success: false as const,
          message,
        };
      } finally {
        operationLock.current = false;
      }
    },
    []
  );

  // ==========================================
  // RESET DRAFT
  // ==========================================

  const resetDraft = useCallback(() => {
    if (operationLock.current) {
      return false;
    }

    requestId.current = null;
    pending.current = null;
    invitationIdRef.current = null;
    templateIdRef.current = null;

    setInvitationId(null);
    setStatus("idle");
    setError(null);
    setLastSaved(null);

    return true;
  }, []);

  // ==========================================
  // PUBLIC HOOK INTERFACE
  // ==========================================

  return {
    invitationId,
    status,
    error,
    errorCode,
    lastSaved,

    isLoading: status === "loading",
    isSaving: status === "saving",
    isSaved: status === "saved",

    loadDraft,
    saveDraft,
    resetDraft,
  };
}
