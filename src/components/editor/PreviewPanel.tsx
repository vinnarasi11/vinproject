"use client";

import { useState } from "react";
import type { ReactElement } from "react";

import {
  Smartphone,
  Monitor,
  RotateCcw,
  Eye,
} from "lucide-react";

import InvitationRenderer from "@/components/invitations/InvitationRenderer";

import type {
  EventDetails,
  InvitationDesign,
} from "@/types/invitation";

interface PreviewPanelProps {
  templateId?: string;
  details: EventDetails;
  design: InvitationDesign;
}

export default function PreviewPanel({
  templateId = "lavender-dreams",
  details,
  design,
}: PreviewPanelProps): ReactElement {
  const [device, setDevice] = useState<
    "mobile" | "desktop"
  >("mobile");

  const [previewKey, setPreviewKey] = useState(0);

  return (
    <section className="w-full space-y-5">

      {/* Preview Header */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Eye
            size={18}
            className="text-violet-600"
          />

          <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
            Live Preview
          </p>
        </div>

        {/* Device Controls */}

        <div className="flex items-center gap-1 rounded-xl border border-violet-100 bg-white p-1">

          <button
            type="button"
            title="Mobile preview"
            aria-label="Mobile preview"
            aria-pressed={device === "mobile"}
            onClick={() => setDevice("mobile")}
            className={`rounded-lg p-2 transition ${
              device === "mobile"
                ? "bg-violet-100 text-violet-700"
                : "text-gray-400 hover:bg-gray-100"
            }`}
          >
            <Smartphone size={19} />
          </button>

          <button
            type="button"
            title="Desktop preview"
            aria-label="Desktop preview"
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
            className={`rounded-lg p-2 transition ${
              device === "desktop"
                ? "bg-violet-100 text-violet-700"
                : "text-gray-400 hover:bg-gray-100"
            }`}
          >
            <Monitor size={19} />
          </button>

          <button
            type="button"
            title="Replay animation"
            aria-label="Replay animation"
            onClick={() =>
              setPreviewKey((previous) => previous + 1)
            }
            className="rounded-lg p-2 text-gray-500 transition hover:bg-violet-50 hover:text-violet-600"
          >
            <RotateCcw size={18} />
          </button>

        </div>
      </div>

      {/* Device Information */}

      <div className="text-center">
        <span className="rounded-full bg-violet-50 px-4 py-2 text-xs font-medium text-violet-700">
          {device === "mobile"
            ? "Mobile Preview"
            : "Desktop Preview"}
        </span>
      </div>

      {/* Preview Container */}

      <div className="rounded-2xl bg-gray-100 p-3 md:p-5">

        <div
          className={`mx-auto overflow-hidden transition-all duration-300 ${
            device === "mobile"
              ? "max-w-[360px] rounded-[32px] border-[7px] border-gray-900 bg-gray-900 shadow-xl"
              : "w-full rounded-xl border-4 border-gray-300 bg-white shadow-md"
          }`}
        >

          {/* Mobile Camera Notch */}

          {device === "mobile" && (
            <div className="flex justify-center bg-gray-900 pb-2 pt-1">
              <div className="h-3 w-20 rounded-full bg-black" />
            </div>
          )}

          {/* Desktop Browser Header */}

          {device === "desktop" && (
            <div className="flex items-center gap-2 border-b border-gray-200 bg-gray-50 px-4 py-3">

              <span className="h-3 w-3 rounded-full bg-red-400" />

              <span className="h-3 w-3 rounded-full bg-yellow-400" />

              <span className="h-3 w-3 rounded-full bg-green-400" />

              <div className="ml-3 flex-1 rounded-md bg-white px-3 py-1 text-center text-xs text-gray-400">
                Invitation Preview
              </div>

            </div>
          )}

          {/* Invitation Renderer */}

          <div className="max-h-[760px] overflow-y-auto">

            <InvitationRenderer
              key={`${templateId}-${previewKey}`}
              templateId={templateId}
              details={details}
              design={design}
            />

          </div>

          {/* Mobile Bottom Bar */}

          {device === "mobile" && (
            <div className="flex justify-center bg-gray-900 py-3">
              <div className="h-1 w-24 rounded-full bg-gray-500" />
            </div>
          )}

        </div>
      </div>

      {/* Preview Footer */}

      <p className="text-center text-xs leading-5 text-gray-400">
        Changes to your invitation will appear here
        automatically.
      </p>

    </section>
  );
}