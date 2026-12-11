"use client";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  Sparkles,
  Star,
  PartyPopper,
} from "lucide-react";

import TemplateDecorations from "./TemplateDecorations";
import type { TemplateProps } from "./TemplateProps";

export default function GoldenMoments({
  details,
  design,
}: TemplateProps) {
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = prefersReducedMotion || design.animation === "none";

  return (
    <section
      className="relative overflow-hidden px-6 py-12 text-center"
      style={{
        backgroundColor: design.backgroundColor,
        color: design.textColor,
      }}
    >
      <TemplateDecorations
        variant="celebration"
        color={design.primaryColor}
        animated={design.animation !== "none"}
      />

      <div
        className="relative mx-auto max-w-xl border px-6 py-12 sm:px-12"
        style={{
          borderColor: design.primaryColor,
        }}
      >
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : {
                  rotate: [0, 15, 0],
                  scale: [1, 1.12, 1],
                }
          }
          transition={{
            duration: 4,
            repeat: 0,
          }}
        >
          <Sparkles
            size={65}
            className="mx-auto"
            style={{
              color: design.primaryColor,
            }}
          />
        </motion.div>

        <p className="mt-7 text-[10px] uppercase tracking-[0.3em]">
          An Exclusive Celebration
        </p>

        <h1 className="mt-6 break-words font-serif text-4xl leading-tight sm:text-6xl">
          {details.title || "An Evening to Remember"}
        </h1>

        <div
          className="my-8 flex items-center justify-center gap-4"
          style={{ color: design.primaryColor }}
        >
          <span className="h-px w-16 bg-current" />

          <Star size={18} />

          <span className="h-px w-16 bg-current" />
        </div>

        <p className="text-lg italic">
          Celebrate the extraordinary
        </p>

        <p className="mt-5 text-sm leading-7">
          {design.welcomeMessage}
        </p>

        <PartyPopper
          size={30}
          className="mx-auto mt-8"
          style={{ color: design.primaryColor }}
        />

        <p className="mt-7 text-xs uppercase tracking-widest">
          Hosted By
        </p>

        <h2 className="mt-3 font-serif text-2xl">
          {details.hostName || "Our Family"}
        </h2>
      </div>
    </section>
  );
}