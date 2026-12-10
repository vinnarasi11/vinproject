"use client";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  Heart,
  Sparkles,
  Flower2,
  Star,
} from "lucide-react";

type DecorationVariant =
  | "wedding"
  | "birthday"
  | "engagement"
  | "celebration";

interface Props {
  variant: DecorationVariant;
  color: string;
}

interface ButterflyProps {
  size?: number;
}

// ======================================================
// CUSTOM BUTTERFLY ICON
// ======================================================

function Butterfly({
  size = 24,
}: ButterflyProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M12 12C8 2 1 2 2 9C2 13 7 15 12 12Z"
        fill="currentColor"
        opacity="0.8"
      />

      <path
        d="M12 12C16 2 23 2 22 9C22 13 17 15 12 12Z"
        fill="currentColor"
        opacity="0.8"
      />

      <path
        d="M12 12C5 11 2 16 6 20C9 22 12 17 12 12Z"
        fill="currentColor"
        opacity="0.6"
      />

      <path
        d="M12 12C19 11 22 16 18 20C15 22 12 17 12 12Z"
        fill="currentColor"
        opacity="0.6"
      />

      <path
        d="M12 8V19M12 8L9 4M12 8L15 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

// ======================================================
// DECORATION POSITIONS
// ======================================================

const positions = [
  { left: "5%", top: "8%", size: 28 },
  { left: "85%", top: "12%", size: 32 },
  { left: "12%", top: "35%", size: 18 },
  { left: "88%", top: "42%", size: 22 },
  { left: "6%", top: "65%", size: 24 },
  { left: "82%", top: "75%", size: 30 },
  { left: "20%", top: "90%", size: 18 },
  { left: "72%", top: "92%", size: 20 },
];

// ======================================================
// MAIN DECORATIONS COMPONENT
// ======================================================

export default function TemplateDecorations({
  variant,
  color,
}: Props) {
  const reducedMotion = useReducedMotion();

  const Icon =
    variant === "wedding"
      ? Flower2
      : variant === "birthday"
        ? Butterfly
        : variant === "engagement"
          ? Heart
          : Star;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >

      {/* Floating Decorative Icons */}

      {positions.map((position, index) => (
        <motion.div
          key={index}
          className="absolute"
          style={{
            left: position.left,
            top: position.top,
            color,
            opacity: 0.22,
          }}
          animate={
            reducedMotion
              ? undefined
              : {
                  y: [0, -12, 0],
                  rotate: [0, 12, 0],
                }
          }
          transition={{
            duration: 4 + index * 0.3,
            repeat: Infinity,
            ease: "easeInOut",
            delay: index * 0.25,
          }}
        >
          <Icon size={position.size} />
        </motion.div>
      ))}

      {/* Animated Sparkles */}

      <motion.div
        className="absolute right-6 top-6"
        style={{
          color,
          opacity: 0.4,
        }}
        animate={
          reducedMotion
            ? undefined
            : {
                scale: [1, 1.2, 1],
                opacity: [0.3, 0.7, 0.3],
              }
        }
        transition={{
          duration: 3,
          repeat: Infinity,
        }}
      >
        <Sparkles size={32} />
      </motion.div>

    </div>
  );
}