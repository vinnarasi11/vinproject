import {
  Check,
  LayoutTemplate,
  CalendarDays,
  Palette,
  Eye,
  Globe,
} from "lucide-react";

const steps = [
  { label: "Template", icon: LayoutTemplate },
  { label: "Event Details", icon: CalendarDays },
  { label: "Design", icon: Palette },
  { label: "Preview", icon: Eye },
  { label: "Publish", icon: Globe },
];

export default function WizardSteps({
  currentStep,
}: {
  currentStep: number;
}) {
  return (
    <div className="grid grid-cols-5 gap-2 rounded-2xl border border-violet-100 bg-white p-4 md:p-6">
      {steps.map((step, index) => {
        const Icon = step.icon;
        const completed = index < currentStep;
        const active = index === currentStep;

        return (
          <div
            key={step.label}
            className="flex flex-col items-center gap-3"
            aria-current={active ? "step" : undefined}
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-full md:h-12 md:w-12 ${
                active || completed
                  ? "bg-violet-700 text-white"
                  : "bg-violet-50 text-violet-400"
              }`}
            >
              {completed ? (
                <Check size={20} />
              ) : (
                <Icon size={20} />
              )}
            </div>

            <p
              className={`text-center text-[10px] font-medium md:text-sm ${
                active
                  ? "text-violet-800"
                  : "text-gray-500"
              }`}
            >
              {step.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}