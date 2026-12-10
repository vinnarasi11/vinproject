
import Link from "next/link";
import {
  Heart,
  Cake,
  Gem,
  PartyPopper,
  ArrowUpRight,
} from "lucide-react";

const categories = [
  {
    title: "Wedding",
    id: "wedding",
    description: "Celebrate your forever.",
    icon: Heart,
    color: "bg-amber-50 text-amber-800",
  },
  {
    title: "Birthday",
    id: "birthday",
    description: "Make every year magical.",
    icon: Cake,
    color: "bg-violet-100 text-violet-800",
  },
  {
    title: "Engagement",
    id: "engagement",
    description: "A beautiful new beginning.",
    icon: Gem,
    color: "bg-pink-50 text-pink-800",
  },
  {
    title: "Celebration",
    id: "celebration",
    description: "Every moment deserves joy.",
    icon: PartyPopper,
    color: "bg-emerald-50 text-emerald-800",
  },
];

export default function Categories() {
  return (
    <section className="section-container py-24">
      <div className="mb-12 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-violet-700">
          EVERY OCCASION
        </p>

        <h2 className="mt-4 text-4xl text-primary-dark md:text-5xl">
          What are you celebrating?
        </h2>

        <p className="mt-4 text-gray-500">
          Find the perfect invitation for your special moment.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {categories.map((category) => {
          const Icon = category.icon;

          return (
            <Link
              key={category.id}
              href={`/templates?category=${category.id}`}
              className="group rounded-3xl border border-gray-100 p-5 transition-all hover:-translate-y-1 hover:border-violet-200 hover:shadow-lg md:p-8"
            >
              <div
                className={`inline-flex rounded-2xl p-4 ${category.color}`}
              >
                <Icon size={28} strokeWidth={1.5} />
              </div>

              <h3 className="mt-6 text-xl font-semibold text-primary-dark">
                {category.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                {category.description}
              </p>

              <ArrowUpRight
                size={19}
                className="mt-6 text-violet-600 transition-transform group-hover:translate-x-1"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
