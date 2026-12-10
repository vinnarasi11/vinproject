"use client";

import { useState } from "react";

import {
  Smartphone,
  Monitor,
  RotateCcw,
} from "lucide-react";

import InvitationRenderer from
  "@/components/invitations/InvitationRenderer";

import type {
  EventDetails,
  InvitationDesign,
} from "@/types/invitation";

interface Props {
  details: EventDetails;
  design: InvitationDesign;
}

export default function PreviewPanel({
  details,
  design,
}: Props) {
  const [device, setDevice] =
    useState<"mobile" | "desktop">("mobile");

  const [previewKey, setPreviewKey] =
    useState(0);

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold tracking-widest text-gray-500">
          LIVE PREVIEW
        </p>

        <div className="flex items-center gap-1 rounded-xl border border-violet-100 bg-white p-1">
          <button
            type="button"
            aria-label="Mobile preview"
            aria-pressed={device === "mobile"}
            onClick={() => setDevice("mobile")}
            className={`rounded-lg p-2 ${
              device === "mobile"
                ? "bg-violet-100 text-violet-700"
                : "text-gray-400"
            }`}
          >
            <Smartphone size={19} />
          </button>

          <button
            type="button"
            aria-label="Desktop preview"
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
            className={`rounded-lg p-2 ${
              device === "desktop"
                ? "bg-violet-100 text-violet-700"
                : "text-gray-400"
            }`}
          >
            <Monitor size={19} />
          </button>

          <button
            type="button"
            aria-label="Replay animation"
            onClick={() =>
              setPreviewKey((current) => current + 1)
            }
            className="rounded-lg p-2 text-gray-500"
          >
            <RotateCcw size={17} />
          </button>
        </div>
      </div>

      <div
        className={`mx-auto overflow-hidden transition-all ${
          device === "mobile"
            ? "max-w-[360px] rounded-[32px] border-[7px] border-gray-900 bg-gray-900"
            : "w-full rounded-2xl border-4 border-gray-300"
        }`}
      >
        <div className="max-h-[760px] overflow-y-auto">
          <InvitationRenderer
            key={previewKey}
            details={details}
            design={design}
          />
        </div>
      </div>
    </section>
  );
}