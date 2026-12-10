
import {
  LayoutTemplate,
  Palette,
  Smartphone,
  Share2,
} from "lucide-react";

const steps = [
  {
    title: "Choose a Template",
    description: "Find a design that matches your celebration.",
    icon: LayoutTemplate,
  },
  {
    title: "Make It Yours",
    description: "Customize names, colors, photos and event details.",
    icon: Palette,
  },
  {
    title: "Preview Your Invitation",
    description: "See exactly how your guests will experience it.",
    icon: Smartphone,
  },
  {
    title: "Publish & Share",
    description: "Share your invitation link with friends and family.",
    icon: Share2,
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="section-container scroll-mt-24 py-24"
    >
      <div className="mb-16 text-center">
        <p className="text-xs font-semibold tracking-widest text-violet-700">
          SIMPLE AND BEAUTIFUL
        </p>

        <h2 className="mt-4 text-4xl text-primary-dark md:text-5xl">
          From idea to invitation
        </h2>

        <p className="mt-4 text-gray-500">
          Create your invitation in four simple steps.
        </p>
      </div>

      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => {
          const Icon = step.icon;

          return (
            <div key={step.title} className="text-center">
              <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-lavender">
                <Icon size={32} className="text-primary-dark" />

                <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary-dark text-xs text-white">
                  {index + 1}
                </span>
              </div>

              <h3 className="mt-7 text-xl font-semibold">
                {step.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-gray-500">
                {step.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
