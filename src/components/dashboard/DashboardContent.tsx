"use client";

import Link from "next/link";

import {
  Mail,
  FileText,
  Globe,
  Users,
  ArrowRight,
  Sparkles,
  Plus,
  CalendarDays,
} from "lucide-react";

import { useAuthStore } from "@/stores/auth.store";

const stats = [
  {
    name: "Total Invitations",
    value: 0,
    icon: Mail,
    color: "bg-violet-100 text-violet-700",
  },
  {
    name: "Draft Invitations",
    value: 0,
    icon: FileText,
    color: "bg-amber-100 text-amber-700",
  },
  {
    name: "Published",
    value: 0,
    icon: Globe,
    color: "bg-emerald-100 text-emerald-700",
  },
  {
    name: "Guest Responses",
    value: 0,
    icon: Users,
    color: "bg-pink-100 text-pink-700",
  },
];

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);

  return (
    <div className="space-y-8">

      <section className="relative overflow-hidden rounded-3xl bg-primary-dark p-8 text-white md:p-10">

        <Sparkles
          size={150}
          strokeWidth={0.5}
          className="absolute -right-6 -top-6 text-white/10"
        />

        <div className="relative">

          <p className="text-xs font-semibold tracking-widest text-violet-200">
            YOUR CELEBRATION WORKSPACE
          </p>

          <h2 className="mt-5 text-3xl md:text-4xl">
            Welcome, {user?.name ?? "Guest"}!
          </h2>

          <p className="mt-4 max-w-lg text-sm leading-7 text-violet-200">
            Your next beautiful celebration starts here.
            Create personalized invitations and make every
            moment unforgettable.
          </p>

          <Link
            href="/dashboard/templates"
            className="mt-7 inline-flex items-center gap-3 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-primary-dark"
          >
            Create Invitation
            <ArrowRight size={18} />
          </Link>

        </div>

      </section>

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article
              key={stat.name}
              className="rounded-2xl border border-violet-100 bg-white p-6"
            >

              <div
                className={`inline-flex rounded-xl p-3 ${stat.color}`}
              >
                <Icon size={23} />
              </div>

              <p className="mt-5 text-sm text-gray-500">
                {stat.name}
              </p>

              <p className="mt-2 text-4xl font-semibold text-gray-900">
                {stat.value}
              </p>

            </article>
          );
        })}

      </section>

      <section className="grid gap-6 xl:grid-cols-3">

        <div className="rounded-3xl border border-violet-100 bg-white p-7 xl:col-span-2">

          <div className="flex items-center justify-between gap-4">

            <h2 className="text-2xl font-semibold text-primary-dark">
              My Invitations
            </h2>

            <Link
              href="/dashboard/templates"
              className="flex items-center gap-2 text-sm font-medium text-violet-700"
            >
              <Plus size={17} />
              Create
            </Link>

          </div>

          <div className="flex flex-col items-center py-16 text-center">

            <div className="rounded-full bg-lavender p-6">
              <Mail
                size={40}
                strokeWidth={1.2}
                className="text-primary-dark"
              />
            </div>

            <h3 className="mt-6 text-xl font-semibold">
              No invitations yet
            </h3>

            <p className="mt-3 max-w-sm text-sm leading-6 text-gray-500">
              Create your first invitation and start
              planning your special celebration.
            </p>

            <Link
              href="/dashboard/templates"
              className="mt-6 rounded-full bg-primary-dark px-6 py-3 text-sm font-semibold text-white"
            >
              Explore Templates
            </Link>

          </div>

        </div>

        <div className="rounded-3xl border border-violet-100 bg-white p-7">

          <h2 className="text-2xl font-semibold text-primary-dark">
            Upcoming Events
          </h2>

          <div className="flex flex-col items-center py-16 text-center">

            <CalendarDays
              size={40}
              strokeWidth={1.2}
              className="text-violet-400"
            />

            <p className="mt-5 text-sm font-medium">
              No upcoming events
            </p>

            <p className="mt-2 text-xs leading-6 text-gray-500">
              Your scheduled celebrations will appear here.
            </p>

          </div>

        </div>

      </section>

    </div>
  );
}