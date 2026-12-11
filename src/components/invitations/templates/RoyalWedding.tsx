"use client";

import {
  Heart,
  Flower2,
} from "lucide-react";

import TemplateDecorations from "./TemplateDecorations";
import type { TemplateProps } from "./TemplateProps";

export default function RoyalWedding({
  details,
  design,
}: TemplateProps) {
  return (
    <section
      className="relative overflow-hidden px-5 py-12 text-center sm:px-10"
      style={{
        backgroundColor: design.backgroundColor,
        color: design.textColor,
      }}
    >
      <TemplateDecorations
        variant="wedding"
        color={design.primaryColor}
        animated={design.animation !== "none"}
      />

      <div
        className="relative mx-auto max-w-xl rounded-t-[120px] border p-7 sm:p-12"
        style={{
          borderColor: design.primaryColor,
        }}
      >
        <Flower2
          size={52}
          className="mx-auto mb-7"
          style={{ color: design.primaryColor }}
        />

        <p className="text-[10px] uppercase tracking-[0.3em]">
          The Wedding Celebration
        </p>

        <p className="mt-5 text-sm">
          {design.welcomeMessage}
        </p>

        <h1 className="mt-7 break-words font-serif text-4xl leading-tight sm:text-6xl">
          {details.title || "Arjun & Priya"}
        </h1>

        <Heart
          size={25}
          className="mx-auto my-6"
          style={{ color: design.primaryColor }}
        />

        <p className="text-sm italic">
          Together forever begins here
        </p>

        <div
          className="mx-auto my-7 h-px w-24"
          style={{
            backgroundColor: design.primaryColor,
          }}
        />

        <p className="text-xs uppercase tracking-widest">
          Hosted by
        </p>

        <p className="mt-3 text-xl font-medium">
          {details.hostName || "Our Families"}
        </p>
      </div>
    </section>
  );
}