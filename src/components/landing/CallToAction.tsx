
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function CallToAction() {
  return (
    <section className="section-container pb-24">
      <div className="rounded-2xl bg-gradient-to-br from-violet-950 to-violet-800 px-6 py-20 text-center text-white md:px-16">

        <h2 className="text-4xl md:text-5xl">
          Find a design for your next event
        </h2>

        <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-violet-200">
          Browse collections for weddings, birthdays, engagements, and other celebrations.
        </p>

        <Link
          href="/#collections"
          className="mt-9 inline-flex items-center gap-3 rounded-full bg-white px-8 py-4 text-sm font-semibold text-neutral-950 hover:bg-violet-100"
        >
          Explore Collections
          <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  );
}
