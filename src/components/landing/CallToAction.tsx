
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

export default function CallToAction() {
  return (
    <section className="section-container pb-24">
      <div className="rounded-[40px] bg-primary-dark px-6 py-20 text-center text-white md:px-16">

        <Sparkles
          size={35}
          strokeWidth={1.3}
          className="mx-auto mb-6 text-violet-200"
        />

        <h2 className="text-4xl md:text-5xl">
          Every celebration deserves
          <span className="mt-2 block italic">
            a beautiful beginning.
          </span>
        </h2>

        <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-violet-200">
          Discover beautiful invitation designs and find inspiration
          for your next special moment.
        </p>

        <Link
          href="/templates"
          className="mt-9 inline-flex items-center gap-3 rounded-full bg-white px-8 py-4 text-sm font-semibold text-primary-dark hover:bg-violet-100"
        >
          Explore Invitations
          <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  );
}
