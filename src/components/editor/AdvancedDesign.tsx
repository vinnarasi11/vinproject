"use client";

import {
  Sparkles,
  Timer,
  ImageIcon,
} from "lucide-react";

import ImageUploader from "./ImageUploader";

import type {
  InvitationDesign,
  AnimationType,
} from "@/types/invitation";

interface Props {
  design: InvitationDesign;
  onChange: (design: InvitationDesign) => void;
}

const animations: {
  value: AnimationType;
  label: string;
}[] = [
  { value: "none", label: "No Animation" },
  { value: "fade", label: "Elegant Fade" },
  { value: "slide", label: "Slide Up" },
  { value: "zoom", label: "Soft Zoom" },
];

export default function AdvancedDesign({
  design,
  onChange,
}: Props) {
  return (
    <section className="mt-10 space-y-8 border-t border-violet-100 pt-8">
      <div className="flex items-center gap-3">
        <ImageIcon
          size={23}
          className="text-violet-600"
        />

        <h3 className="text-xl font-semibold text-violet-950">
          Photos & Background
        </h3>
      </div>

      <ImageUploader
        label="Cover photo"
        value={design.coverImage}
        onChange={(coverImage) =>
          onChange({
            ...design,
            coverImage,
          })
        }
      />

      <ImageUploader
        label="Background image"
        value={design.backgroundImage}
        onChange={(backgroundImage) =>
          onChange({
            ...design,
            backgroundImage,
          })
        }
      />

      <div className="border-t border-violet-100 pt-7">
        <div className="flex items-center gap-3">
          <Sparkles
            size={22}
            className="text-violet-600"
          />

          <h3 className="text-xl font-semibold text-violet-950">
            Entrance Animation
          </h3>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {animations.map((animation) => (
            <button
              key={animation.value}
              type="button"
              aria-pressed={
                (design.animation ?? "none") ===
                animation.value
              }
              onClick={() =>
                onChange({
                  ...design,
                  animation: animation.value,
                })
              }
              className={`rounded-xl border px-4 py-4 text-sm ${
                (design.animation ?? "none") ===
                animation.value
                  ? "border-violet-600 bg-violet-100 font-semibold text-violet-800"
                  : "border-gray-200 text-gray-600"
              }`}
            >
              {animation.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-2xl border border-violet-100 p-5">
        <div className="flex items-center gap-3">
          <Timer
            size={25}
            className="text-violet-600"
          />

          <div>
            <p className="text-sm font-semibold">
              Event Countdown
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Show the time remaining until the event.
            </p>
          </div>
        </div>

        <input
          type="checkbox"
          aria-label="Show event countdown"
          checked={design.showCountdown ?? false}
          onChange={(e) =>
            onChange({
              ...design,
              showCountdown: e.target.checked,
            })
          }
          className="h-5 w-5 accent-violet-700"
        />
      </div>
    </section>
  );
}