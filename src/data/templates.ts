import type { InvitationTemplate } from "@/types/template";

export const templates: InvitationTemplate[] = [
  {
    id: "royal-wedding",
    name: "Royal Wedding",
    category: "wedding",
    description:
      "Ivory stationery with warm brass accents for a formal wedding.",
    background: "#FFF9ED",
    accent: "#926B30",
    sampleTitle: "Arjun & Priya",
    sampleSubtitle: "Please join us for our wedding",
    version: 1,
  },
  {
    id: "lavender-dreams",
    name: "Lavender Dreams",
    category: "birthday",
    description:
      "A soft lavender suite with a deep plum accent for a birthday celebration.",
    background: "#F3E8FF",
    accent: "#7C3AED",
    sampleTitle: "Anika turns 30",
    sampleSubtitle: "Join us for dinner and celebrations",
    version: 1,
  },
  {
    id: "forever-together",
    name: "Forever Together",
    category: "engagement",
    description:
      "A muted blush invitation with rose accents for an engagement celebration.",
    background: "#FFF1F2",
    accent: "#9F3658",
    sampleTitle: "Maya & Dev",
    sampleSubtitle: "Please join us to celebrate our engagement",
    version: 1,
  },
  {
    id: "golden-moments",
    name: "Golden Moments",
    category: "celebration",
    description:
      "A charcoal and champagne invitation for evening receptions and formal celebrations.",
    background: "#171717",
    accent: "#D4AF37",
    sampleTitle: "An Evening of Celebration",
    sampleSubtitle: "Join us for dinner and a toast",
    version: 1,
  },
];