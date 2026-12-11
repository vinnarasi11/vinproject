"use client";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  Heart,
  Flower2,
} from "lucide-react";

import TemplateDecorations from "./TemplateDecorations";
import type { TemplateProps } from "./TemplateProps";

export default function ForeverTogether({
  details,
  design,
}: TemplateProps) {
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = prefersReducedMotion || design.animation === "none";

  return (
    <section
      className="relative overflow-hidden px-6 py-14 text-center"
      style={{
        backgroundColor: design.backgroundColor,
        color: design.textColor,
      }}
    >
      <TemplateDecorations
        variant="engagement"
        color={design.primaryColor}
        animated={design.animation !== "none"}
      />

      <div className="relative mx-auto max-w-lg">
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : {
                  scale: [1, 1.08, 1],
                }
          }
          transition={{
            duration: 2.5,
            repeat: 0,
          }}
        >
          <Heart
            size={76}
            className="mx-auto"
            strokeWidth={1}
            style={{
              color: design.primaryColor,
              fill: `${design.primaryColor}18`,
            }}
          />
        </motion.div>

        <p className="mt-7 text-[10px] uppercase tracking-[0.3em]">
          The Beginning of Forever
        </p>

        <h1 className="mt-6 break-words font-serif text-4xl leading-tight sm:text-6xl">
          {details.title || "Together Forever"}
        </h1>

        <p className="mt-5 text-base italic">
          Two hearts. One beautiful journey.
        </p>

        <div
          className="my-8 flex items-center justify-center gap-4"
          style={{ color: design.primaryColor }}
        >
          <span className="h-px w-14 bg-current opacity-40" />

          <Flower2 size={24} />

          <span className="h-px w-14 bg-current opacity-40" />
        </div>

        <p className="text-sm leading-7">
          {design.welcomeMessage}
        </p>

        <p className="mt-7 text-xs uppercase tracking-widest">
          Hosted With Love By
        </p>

        <h2 className="mt-3 text-2xl font-serif">
          {details.hostName || "Our Families"}
        </h2>
      </div>
    </section>
  );
}