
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
    description: "Ceremonies and receptions.",
    icon: Heart,
    color: "bg-amber-50 text-amber-800",
  },
  {
    title: "Birthday",
    id: "birthday",
    description: "Birthday parties and milestone events.",
    icon: Cake,
    color: "bg-violet-100 text-violet-800",
  },
  {
    title: "Engagement",
    id: "engagement",
    description: "Engagement parties and announcements.",
    icon: Gem,
    color: "bg-pink-50 text-pink-800",
  },
  {
    title: "Celebration",
    id: "celebration",
    description: "Dinners, anniversaries, and gatherings.",
    icon: PartyPopper,
    color: "bg-emerald-50 text-emerald-800",
  },
];

export default function Categories() {
  return (
    <section id="collections" aria-labelledby="collections-heading" className="section-container scroll-mt-20 py-24">
      <div className="mb-12 text-center">
        <h2 id="collections-heading" className="text-4xl text-neutral-950 md:text-5xl">
          Invitation <span className="text-violet-700">Collections</span>
        </h2>

        <p className="mt-4 text-gray-500">
          Choose an occasion and sign in to browse its invitation designs.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {categories.map((category) => {
          const Icon = category.icon;

          return (
            <Link
              key={category.id}
              href={`/dashboard/templates?category=${category.id}`}
              className="group rounded-3xl border border-violet-100 bg-white p-5 transition-all hover:-translate-y-1 hover:border-violet-200 hover:shadow-lg md:p-8"
            >
              <div
                className={`inline-flex rounded-2xl p-4 ${category.color}`}
              >
                <Icon size={28} strokeWidth={1.5} />
              </div>

              <h3 className="mt-6 text-xl font-semibold text-neutral-950">
                {category.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                {category.description}
              </p>

              <ArrowUpRight
                size={19}
                className="mt-6 text-violet-700 transition-transform group-hover:translate-x-1"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
