"use client";
import AdvancedDesign from "./AdvancedDesign";
import type {
  InvitationDesign,
} from "@/types/invitation";

const palettes = [
  {
    name: "Lavender",
    backgroundColor: "#EDE9FE",
    primaryColor: "#8B5CF6",
    textColor: "#4C1D95",
  },
  {
    name: "Royal Gold",
    backgroundColor: "#FFF9F0",
    primaryColor: "#B8860B",
    textColor: "#594018",
  },
  {
    name: "Rose Pink",
    backgroundColor: "#FCE7F3",
    primaryColor: "#DB2777",
    textColor: "#831843",
  },
  {
    name: "Sage Green",
    backgroundColor: "#ECFDF5",
    primaryColor: "#059669",
    textColor: "#064E3B",
  },
];

interface Props {
  design: InvitationDesign;
  onChange: (design: InvitationDesign) => void;
}

export default function DesignStep({
  design,
  onChange,
}: Props) {
    <AdvancedDesign
  design={design}
  onChange={onChange}
/>
  return (
    <section>
      <h2 className="text-2xl font-semibold text-violet-950">
        Make it yours
      </h2>

      <p className="mt-2 text-sm text-gray-500">
        Personalize your invitation colours and style.
      </p>

      <h3 className="mt-8 text-sm font-semibold">
        Colour palettes
      </h3>

      <div className="mt-4 grid grid-cols-2 gap-4">
        {palettes.map((palette) => (
          <button
            key={palette.name}
            type="button"
            onClick={() =>
              onChange({
                ...design,
                backgroundColor:
                  palette.backgroundColor,
                primaryColor:
                  palette.primaryColor,
                textColor:
                  palette.textColor,
              })
            }
            className="rounded-xl border border-violet-100 bg-white p-4 text-left hover:border-violet-600"
          >
            <div className="flex gap-2">
              {[
                palette.backgroundColor,
                palette.primaryColor,
                palette.textColor,
              ].map((color) => (
                <div
                  key={color}
                  style={{ backgroundColor: color }}
                  className="h-9 w-9 rounded-full border border-black/5"
                />
              ))}
            </div>

            <p className="mt-3 text-sm font-medium">
              {palette.name}
            </p>
          </button>
        ))}
      </div>

      <h3 className="mt-8 text-sm font-semibold">
        Custom colours
      </h3>

      <div className="mt-4 space-y-4">
        {(
          [
            ["backgroundColor", "Background"],
            ["primaryColor", "Accent colour"],
            ["textColor", "Text colour"],
          ] as const
        ).map(([key, label]) => (
          <label
            key={key}
            className="flex items-center justify-between rounded-xl border border-violet-100 p-4"
          >
            <span className="text-sm">{label}</span>

            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500">
                {design[key]}
              </span>

              <input
                type="color"
                value={design[key]}
                onChange={(e) =>
                  onChange({
                    ...design,
                    [key]: e.target.value,
                  })
                }
                className="h-10 w-12 cursor-pointer"
              />
            </div>
          </label>
        ))}
      </div>

      <label className="mt-8 block text-sm font-semibold">
        Typography

        <select
          value={design.fontFamily}
          onChange={(e) =>
            onChange({
              ...design,
              fontFamily: e.target.value as
                | "serif"
                | "sans-serif",
            })
          }
          className="mt-3 w-full rounded-xl border border-violet-200 p-4"
        >
          <option value="serif">
            Elegant Classic
          </option>

          <option value="sans-serif">
            Modern Minimal
          </option>
        </select>
      </label>

      <label className="mt-6 block text-sm font-semibold">
        Welcome message

        <input
          value={design.welcomeMessage}
          maxLength={150}
          onChange={(e) =>
            onChange({
              ...design,
              welcomeMessage: e.target.value,
            })
          }
          className="mt-3 w-full rounded-xl border border-violet-200 p-4"
        />
      </label>
    </section>
    
  );
}