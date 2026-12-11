import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { TemplateMotif } from "@/components/invitations/templates/TemplateDecorations";

export default function Hero() {
  return (
    <section className="overflow-hidden border-b border-violet-100 bg-[radial-gradient(ellipse_at_top_right,#e5d3ff,transparent_58%),linear-gradient(135deg,#fcfaff,#f1e8fd)]">
      <div className="section-container grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.12fr_1fr] lg:py-24">
        <div className="studio-enter">
          <h1 className="max-w-3xl text-[clamp(2.6rem,6vw,5.8rem)] font-semibold leading-[1.05] tracking-tight text-violet-950">
            Digital invitations
            <span className="mt-2 block font-normal italic text-violet-700">made personal.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-8 text-violet-950/75 md:text-lg">
            Design an invitation, share it with a link, and manage guest responses in one place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" className="inline-flex items-center gap-2 rounded-lg bg-primary-dark px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-950">
              Get started
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link href="/#collections" className="inline-flex items-center rounded-lg border border-violet-300 bg-white/70 px-5 py-3 text-sm font-semibold text-violet-950 transition hover:bg-white">
              Explore collections
            </Link>
          </div>
        </div>

        <div className="studio-enter mx-auto w-full max-w-sm rounded-2xl bg-violet-950 p-3 shadow-2xl shadow-violet-950/25 lg:max-w-[440px]">
          <div className="rounded-xl border border-violet-300/45 bg-[linear-gradient(135deg,#411b63,#26133e)] p-4 text-center text-violet-50">
            <div className="rounded-lg border border-violet-200/30 px-4 py-8 sm:py-11">
              <div className="text-violet-200"><TemplateMotif variant="wedding" size={26} /></div>
              <p className="mt-5 text-xs font-medium uppercase tracking-[0.23em] text-violet-200">
                Wedding invitation
              </p>
              <p className="mt-4 font-display text-4xl leading-tight sm:text-5xl">Arun &amp; Priya</p>
              <p className="mt-3 text-sm text-violet-100">Together with their families, invite you to celebrate.</p>
              <div className="mx-auto my-5 h-px w-16 bg-violet-300/60" />
              <p className="flex items-center justify-center gap-2 text-sm text-violet-100">
                <CalendarDays size={15} aria-hidden="true" />
                21 February 2027
              </p>
              <p className="mt-3 flex items-center justify-center gap-2 text-sm text-violet-100">
                <MapPin size={15} aria-hidden="true" />
                Bengaluru, India
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
