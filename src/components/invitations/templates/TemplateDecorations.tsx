import { Flower2, Gem, Orbit, Sparkles } from "lucide-react";
import type { EventCategory } from "@/types/template";

const motifs = {
  wedding: Flower2,
  birthday: Orbit,
  engagement: Gem,
  celebration: Sparkles,
};

export function TemplateMotif({
  variant,
  animated = true,
  size = 34,
}: {
  variant: EventCategory;
  animated?: boolean;
  size?: number;
}) {
  const Icon = motifs[variant];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex rounded-full border p-2.5 ${animated ? "invitation-motif" : ""}`}
      data-variant={variant}
    >
      <Icon size={size} strokeWidth={1.35} />
    </span>
  );
}

export default function TemplateDecorations({
  variant,
  color,
  animated = true,
}: {
  variant: EventCategory;
  color: string;
  animated?: boolean;
}) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ color }}>
      <div className="absolute -left-5 top-8 opacity-20 sm:left-14">
        <TemplateMotif variant={variant} size={42} animated={animated} />
      </div>
      <div className="absolute -right-4 bottom-10 opacity-20 sm:right-14">
        <TemplateMotif variant={variant} size={32} animated={animated} />
      </div>
    </div>
  );
}
