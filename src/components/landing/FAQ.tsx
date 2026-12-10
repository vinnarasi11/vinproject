
import { Plus } from "lucide-react";

const questions = [
  {
    question: "What is Invite Studio?",
    answer:
      "Invite Studio is a digital invitation platform designed for creating and sharing personalized event invitations.",
  },
  {
    question: "What types of events will be supported?",
    answer:
      "Weddings, birthdays, engagements, anniversaries and other celebrations.",
  },
  {
    question: "Will guests need to install an application?",
    answer:
      "No. Published invitations will be accessible through a web browser.",
  },
  {
    question: "Can I customize my invitation?",
    answer:
      "The invitation editor will support event details, colors, fonts, photos, videos and optional sections.",
  },
  {
    question: "Can I send reminders to guests?",
    answer:
      "Reminder delivery is planned for a later development phase and will require guest consent.",
  },
  {
    question: "Can I use the platform now?",
    answer:
      "This is currently a frontend development preview. Real accounts, publishing and notifications are not yet available.",
  },
];

export default function FAQ() {
  return (
    <section className="section-container py-24">
      <div className="mx-auto max-w-3xl">
        <div className="mb-12 text-center">
          <p className="text-xs font-semibold tracking-widest text-violet-700">
            HAVE QUESTIONS?
          </p>

          <h2 className="mt-4 text-4xl text-primary-dark">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-4">
          {questions.map((item) => (
            <details
              key={item.question}
              className="group rounded-2xl border border-violet-100 bg-white p-6"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {item.question}

                <Plus
                  size={19}
                  className="shrink-0 text-violet-600 transition-transform group-open:rotate-45"
                />
              </summary>

              <p className="mt-4 text-sm leading-7 text-gray-500">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
