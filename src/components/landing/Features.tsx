
import {
  Smartphone,
  Users,
  MapPin,
  QrCode,
  Bell,
  Paintbrush,
} from "lucide-react";

const features = [
  {
    title: "Mobile-first Invitations",
    description: "Beautiful invitations on every screen.",
    icon: Smartphone,
  },
  {
    title: "RSVP Management",
    description: "Manage guest responses in one place.",
    icon: Users,
  },
  {
    title: "Venue Directions",
    description: "Help guests easily find your celebration.",
    icon: MapPin,
  },
  {
    title: "QR Code Sharing",
    description: "Share invitations with a simple scan.",
    icon: QrCode,
  },
  {
    title: "Event Reminders",
    description: "Keep guests informed about upcoming events.",
    icon: Bell,
  },
  {
    title: "Personalized Designs",
    description: "Customize colors, photos, fonts and content.",
    icon: Paintbrush,
  },
];

export default function Features() {
  return (
    <section id="about" className="scroll-mt-24 bg-violet-50 py-24">
      <div className="section-container">
        <div className="mb-12 text-center">
          <p className="text-xs font-semibold tracking-widest text-violet-700">
            MORE THAN AN INVITATION
          </p>

          <h2 className="mt-4 text-4xl text-primary-dark md:text-5xl">
            Everything your celebration needs
          </h2>

          <p className="mt-4 text-gray-500">
            Planned platform features
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="rounded-3xl border border-violet-100 bg-white p-8"
              >
                <Icon
                  size={30}
                  strokeWidth={1.5}
                  className="text-violet-600"
                />

                <h3 className="mt-6 text-xl font-semibold">
                  {feature.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-500">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
