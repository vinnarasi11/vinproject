import type { InvitationTemplate } from "@/types/template";

export const templates: InvitationTemplate[] = [
  {
    id: "royal-wedding",
    name: "Royal Wedding",
    category: "wedding",
    description:
      "A timeless wedding invitation with ivory tones, royal gold and elegant floral decorations.",
    background: "#FFF9ED",
    accent: "#926B30",
    sampleTitle: "Arjun & Priya",
    sampleSubtitle: "Together forever begins here",
    version: 1,
  },
  {
    id: "lavender-dreams",
    name: "Lavender Dreams",
    category: "birthday",
    description:
      "A magical birthday invitation with lavender colours, floating butterflies and playful celebrations.",
    background: "#F3E8FF",
    accent: "#7C3AED",
    sampleTitle: "A Magical Birthday",
    sampleSubtitle: "Come celebrate with us",
    version: 1,
  },
  {
    id: "forever-together",
    name: "Forever Together",
    category: "engagement",
    description:
      "A romantic engagement invitation featuring blush pink, delicate hearts and elegant typography.",
    background: "#FFF1F2",
    accent: "#9F3658",
    sampleTitle: "Together Forever",
    sampleSubtitle: "The beginning of our forever",
    version: 1,
  },
  {
    id: "golden-moments",
    name: "Golden Moments",
    category: "celebration",
    description:
      "A luxurious black and gold invitation for memorable celebrations and special occasions.",
    background: "#171717",
    accent: "#D4AF37",
    sampleTitle: "An Evening to Remember",
    sampleSubtitle: "Celebrate the extraordinary",
    version: 1,
  },
];