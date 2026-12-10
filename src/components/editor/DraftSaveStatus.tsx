"use client";

import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Loader2,
} from "lucide-react";

interface DraftSaveStatusProps {
  status:
    | "idle"
    | "loading"
    | "saving"
    | "saved"
    | "error";

  lastSaved: string | null;
  error?: string | null;
}

export default function DraftSaveStatus({
  status,
  lastSaved,
  error,
}: DraftSaveStatusProps) {
  if (
    status === "saving" ||
    status === "loading"
  ) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 text-sm text-violet-600"
      >
        <Loader2
          size={16}
          className="animate-spin"
        />

        {status === "loading"
          ? "Loading draft..."
          : "Saving to database..."}
      </div>
    );
  }

  if (status === "error") {
    return (
      <div
        role="alert"
        className="flex items-center gap-2 text-sm text-red-600"
      >
        <CloudOff size={16} />

        <span>
          {error || "Unable to save draft"}
        </span>
      </div>
    );
  }

  if (status === "saved") {
    return (
      <div
        role="status"
        className="flex items-center gap-2 text-sm text-green-600"
      >
        <CheckCircle2 size={16} />

        <span>
          All changes saved

          {lastSaved && (
            <>
              {" · "}
              {new Date(
                lastSaved
              ).toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </>
          )}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-sm text-gray-500">
      <Cloud size={16} />
      Draft not saved yet
    </div>
  );
}