
"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Sparkles,
  Heart,
  CalendarDays,
  MapPin,
} from "lucide-react";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-cream">
      <div className="section-container grid min-h-[650px] items-center gap-14 py-20 lg:grid-cols-2">

        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative z-10"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white px-4 py-2 text-xs font-semibold text-primary-dark">
            <Sparkles size={15} />
            MADE FOR YOUR SPECIAL MOMENTS
          </div>

          <h1 className="text-5xl font-semibold leading-[1.15] text-primary-dark md:text-6xl lg:text-7xl">
            Beautiful Invitations.
            <span className="mt-2 block italic text-violet-600">
              Unforgettable Moments.
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-base leading-8 text-gray-600 md:text-lg">
            Create personalized digital invitations for weddings,
            birthdays, engagements and every celebration worth
            remembering.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/templates"
              className="inline-flex items-center gap-3 rounded-full bg-primary-dark px-7 py-4 text-sm font-semibold text-white hover:bg-violet-800"
            >
              Create Your Invitation
              <ArrowRight size={18} />
            </Link>

            <Link
              href="/login"
              className="rounded-full border border-violet-300 px-7 py-4 text-sm font-semibold text-primary-dark hover:bg-lavender"
            >
              Explore Templates
            </Link>
          </div>

          <p className="mt-7 text-sm text-gray-500">
            Design in minutes. Share with everyone.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="relative mx-auto w-full max-w-[450px]"
        >
          <div className="absolute inset-0 rotate-6 rounded-[40px] bg-violet-200" />

          <div className="relative overflow-hidden rounded-[40px] border border-violet-100 bg-white p-4 shadow-xl">

            <div className="rounded-[30px] bg-gradient-to-b from-violet-100 to-cream px-6 py-14 text-center">

              <Heart
                className="mx-auto mb-8 text-violet-500"
                size={38}
                strokeWidth={1}
              />

              <p className="text-xs tracking-[0.35em] text-violet-700">
                TOGETHER FOREVER
              </p>

              <h2 className="mt-6 text-5xl italic text-primary-dark">
                Arun
                <span className="my-3 block text-2xl">&</span>
                Priya
              </h2>

              <p className="mt-6 text-sm text-gray-600">
                Invite you to celebrate their wedding
              </p>

              <div className="mx-auto my-7 h-px w-24 bg-violet-300" />

              <div className="flex items-center justify-center gap-2 text-sm text-primary-dark">
                <CalendarDays size={17} />
                21 February 2027
              </div>

              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-primary-dark">
                <MapPin size={17} />
                Bengaluru, India
              </div>

              <Link
                href="/templates"
                className="mt-8 inline-block rounded-full bg-primary-dark px-7 py-3 text-sm text-white"
              >
                View Collection
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
