"use client";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  Cake,
  Gift,
  PartyPopper,
  Sparkles,
} from "lucide-react";

import TemplateDecorations from "./TemplateDecorations";
import type { TemplateProps } from "./TemplateProps";

const balloonColors = [
  "#A78BFA",
  "#F9A8D4",
  "#C4B5FD",
  "#F5D0E1",
  "#DDD6FE",
];

export default function LavenderDreams({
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
        variant="birthday"
        color={design.primaryColor}
        animated={design.animation !== "none"}
      />

      <div className="relative mx-auto flex max-w-sm justify-center gap-3">
        {balloonColors.map((color, index) => (
          <motion.div
            key={color}
            animate={
              reducedMotion
                ? undefined
                : {
                    y: [0, -12, 0],
                    rotate: [-4, 4, -4],
                  }
            }
            transition={{
              duration: 3 + index * 0.4,
              repeat: 0,
              delay: index * 0.2,
            }}
          >
            <div
              className="h-16 w-11 rounded-[50%] shadow-sm"
              style={{
                backgroundColor: color,
              }}
            />

            <div
              className="mx-auto h-10 w-px"
              style={{
                backgroundColor: color,
              }}
            />
          </motion.div>
        ))}
      </div>

      <div className="relative mx-auto mt-4 max-w-lg">
        <Cake
          size={64}
          className="mx-auto"
          style={{ color: design.primaryColor }}
        />

        <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.25em]">
          Let&apos;s Celebrate Together
        </p>

        <h1 className="mt-5 break-words font-serif text-4xl leading-tight sm:text-6xl">
          {details.title || "A Magical Birthday"}
        </h1>

        <p className="mt-5 text-sm leading-7">
          {design.welcomeMessage}
        </p>

        <p className="mt-4 text-sm italic">
          A little magic, a lot of happiness!
        </p>

        <div
          className="mt-8 flex justify-center gap-7"
          style={{ color: design.primaryColor }}
        >
          <Gift size={28} />
          <PartyPopper size={28} />
          <Sparkles size={28} />
        </div>

        <div className="mt-8 rounded-3xl bg-white/60 p-5">
          <p className="text-xs uppercase tracking-widest">
            Your Lovely Host
          </p>

          <h2 className="mt-2 text-2xl font-semibold">
            {details.hostName || "Our Family"}
          </h2>
        </div>
      </div>
    </section>
  );
}