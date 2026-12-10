"use client";


import Link from "next/link";

import {
  Plus,
  Mail,
  Pencil,
  Globe,
  Users,
  CalendarDays,
  ArrowUpRight,
  ArrowRight,
  LayoutTemplate,
  CheckCircle2,
  Clock,
  XCircle,
  Sparkles,
  MapPin,
  MessageSquare,
  Bell,
  Archive,
} from "lucide-react";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

import CustomerNameForm from "@/components/auth/CustomerNameForm";
import { useWorkspaceRecords } from "@/hooks/useWorkspaceRecords";
import { useAuthStore } from "@/stores/auth.store";

import { templates } from "@/data/templates";

// ======================================================
// DATE FORMATTER
// ======================================================

function formatDate(date: string) {
  if (!date) return "Date not selected";

  const parsed = new Date(`${date}T00:00:00Z`);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

// ======================================================
// STATUS STYLES
// ======================================================

const statusStyles = {
  draft: "bg-amber-50 text-amber-700",
  published: "bg-emerald-50 text-emerald-700",
  archived: "bg-gray-100 text-gray-600",
};

// ======================================================
// DASHBOARD COMPONENT
// ======================================================

export default function DashboardContent() {
  const user = useAuthStore(
    (state) => state.user
  );

  const { invitations, responses } = useWorkspaceRecords();

  const myInvitations = invitations
    .filter(
      (item) => item.ownerId === user?.id
    )
    .sort(
      (a, b) =>
        Date.parse(b.updatedAt) -
        Date.parse(a.updatedAt)
    );

  const totalInvitations =
    myInvitations.length;

  const draftCount = myInvitations.filter(
    (item) => item.status === "draft"
  ).length;

  const publishedCount = myInvitations.filter(
    (item) => item.status === "published"
  ).length;

  const archivedCount = myInvitations.filter(
    (item) => item.status === "archived"
  ).length;

  // ====================================================
  // FILTER USER RSVP RESPONSES
  // ====================================================

  const myInvitationIds = new Set(
    myInvitations.map((item) => item.id)
  );

  const myResponses = responses.filter(
    (response) =>
      myInvitationIds.has(
        response.invitationId
      )
  );

  const totalRSVPs = myResponses.length;

  const attendingCount = myResponses.filter(
    (response) =>
      response.status === "attending"
  ).length;

  const maybeCount = myResponses.filter(
    (response) =>
      response.status === "maybe"
  ).length;

  const declinedCount = myResponses.filter(
    (response) =>
      response.status === "declined"
  ).length;

  const confirmedGuests = myResponses
    .filter(
      (response) =>
        response.status === "attending"
    )
    .reduce(
      (total, response) =>
        total + response.guestCount,
      0
    );

  const reminderSubscribers =
    myResponses.filter(
      (response) =>
        response.reminderConsent &&
        Boolean(response.phone)
    ).length;

  const attendanceRate =
    totalRSVPs > 0
      ? Math.round(
          (attendingCount / totalRSVPs) * 100
        )
      : 0;

  // ====================================================
  // STATISTICS CARDS
  // ====================================================

  const stats = [
    {
      label: "Total Invitations",
      value: totalInvitations,
      description: "All your invitations",
      icon: Mail,
      iconClass:
        "bg-violet-100 text-violet-600",
    },
    {
      label: "Draft Invitations",
      value: draftCount,
      description: "Waiting to be published",
      icon: Pencil,
      iconClass:
        "bg-amber-100 text-amber-600",
    },
    {
      label: "Published Invitations",
      value: publishedCount,
      description: "Published invitations",
      icon: Globe,
      iconClass:
        "bg-emerald-100 text-emerald-600",
    },
    {
      label: "RSVP Responses",
      value: totalRSVPs,
      description: "Total guest responses",
      icon: MessageSquare,
      iconClass:
        "bg-blue-100 text-blue-600",
    },
    {
      label: "Confirmed Guests",
      value: confirmedGuests,
      description: "Confirmed attendees",
      icon: Users,
      iconClass:
        "bg-pink-100 text-pink-600",
    },
    {
      label: "Reminder Subscribers",
      value: reminderSubscribers,
      description: "Responses with reminder consent",
      icon: Bell,
      iconClass:
        "bg-indigo-100 text-indigo-600",
    },
  ];

  // ====================================================
  // RSVP PIE CHART
  // ====================================================

  const rsvpData = [
    {
      name: "Attending",
      value: attendingCount,
      color: "#10B981",
    },
    {
      name: "Maybe",
      value: maybeCount,
      color: "#F59E0B",
    },
    {
      name: "Declined",
      value: declinedCount,
      color: "#EF4444",
    },
  ];

  // ====================================================
  // INVITATION BAR CHART
  // ====================================================

  const invitationData = [
    {
      name: "Draft",
      count: draftCount,
      color: "#F59E0B",
    },
    {
      name: "Published",
      count: publishedCount,
      color: "#8B5CF6",
    },
    {
      name: "Archived",
      count: archivedCount,
      color: "#94A3B8",
    },
  ];

  // ====================================================
  // RECENT INVITATIONS AND RESPONSES
  // ====================================================

  const recentInvitations =
    myInvitations.slice(0, 5);

  const recentResponses = [...myResponses]
    .sort(
      (a, b) =>
        Date.parse(b.createdAt) -
        Date.parse(a.createdAt)
    )
    .slice(0, 5);

  // ====================================================
  // QUICK ACTIONS
  // ====================================================

  const quickActions = [
    {
      title: "Create Invitation",
      description: "Design a new invitation",
      href: "/dashboard/create",
      icon: Plus,
      color: "bg-violet-100 text-violet-600",
    },
    {
      title: "Browse Templates",
      description: "Explore premium designs",
      href: "/dashboard/templates",
      icon: LayoutTemplate,
      color: "bg-pink-100 text-pink-600",
    },
    {
      title: "Manage Invitations",
      description: "View and share invitations",
      href: "/dashboard/invitations",
      icon: Mail,
      color: "bg-blue-100 text-blue-600",
    },
  ];

  // ====================================================
  // DASHBOARD UI
  // ====================================================

  return (
    <main className="min-w-0 space-y-8">

      {/* ============================================= */}
      {/* PAGE HEADER */}
      {/* ============================================= */}

      {user?.needsName && <CustomerNameForm />}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-violet-600">
            Your Workspace
          </p>

          <h1 className="text-3xl font-semibold tracking-tight text-gray-900">
            Dashboard Overview
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage your invitations and track
            guest responses.
          </p>
        </div>

        <Link
          href="/dashboard/create"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
        >
          <Plus size={18} />
          Create Invitation
        </Link>

      </div>

      {/* ============================================= */}
      {/* WELCOME BANNER */}
      {/* ============================================= */}

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-700 via-violet-600 to-purple-500 p-7 text-white sm:p-10">

        <div
          aria-hidden="true"
          className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10"
        />

        <div
          aria-hidden="true"
          className="absolute -bottom-24 right-32 h-64 w-64 rounded-full bg-white/10"
        />

        <div className="relative max-w-2xl">

          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-medium">
            <Sparkles size={15} />
            Your Creative Space
          </div>

          <h2 className="text-3xl font-semibold leading-tight sm:text-4xl">
            Welcome back,{" "}
            {user?.needsName ? "Guest" : user?.name || "Guest"}!
          </h2>

          <p className="mt-4 max-w-lg text-sm leading-7 text-violet-100">
            Every celebration deserves a beautiful
            invitation. Create memorable experiences,
            share them with your loved ones and manage
            everything in one place.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">

            <Link
              href="/dashboard/create"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-violet-700 transition hover:bg-violet-50"
            >
              <Plus size={17} />
              Create New
            </Link>

            <Link
              href="/dashboard/templates"
              className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/10"
            >
              Explore Templates
              <ArrowUpRight size={16} />
            </Link>

          </div>

        </div>

        <Mail
          aria-hidden="true"
          size={150}
          strokeWidth={0.8}
          className="absolute bottom-8 right-12 hidden rotate-12 text-white/20 xl:block"
        />

      </section>

      {/* ============================================= */}
      {/* STATISTICS CARDS */}
      {/* ============================================= */}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-6">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article
              key={stat.label}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md"
            >

              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconClass}`}
              >
                <Icon size={21} />
              </div>

              <p className="mt-5 text-xs font-medium text-gray-500">
                {stat.label}
              </p>

              <h3 className="mt-2 text-3xl font-semibold tracking-tight text-gray-900">
                {stat.value}
              </h3>

              <p className="mt-3 text-[11px] leading-5 text-gray-400">
                {stat.description}
              </p>

            </article>
          );
        })}

      </section>

      {/* ============================================= */}
      {/* ANALYTICS HEADER */}
      {/* ============================================= */}

      <div>

        <h2 className="text-xl font-semibold text-gray-900">
          Invitation Analytics
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Monitor your invitation performance
          and guest attendance.
        </p>

      </div>

      {/* ============================================= */}
      {/* ANALYTICS CHARTS */}
      {/* ============================================= */}

      <section className="grid min-w-0 gap-6 xl:grid-cols-2">

        {/* RSVP BREAKDOWN */}

        <article className="min-w-0 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">

          <div className="flex items-start justify-between gap-3">

            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                RSVP Breakdown
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                Guest attendance responses
              </p>
            </div>

            <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
              <Users size={20} />
            </div>

          </div>

          {totalRSVPs > 0 ? (
            <div className="relative mt-5 h-[260px] min-w-0">

              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
              >
                <PieChart>
                  <Pie
                    data={rsvpData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={75}
                    outerRadius={105}
                    paddingAngle={3}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {rsvpData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color}
                      />
                    ))}
                  </Pie>

                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                <p className="text-3xl font-semibold text-gray-900">
                  {totalRSVPs}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Responses
                </p>

              </div>

            </div>
          ) : (
            <div className="flex h-[260px] flex-col items-center justify-center">

              <div className="flex h-44 w-44 items-center justify-center rounded-full border-[22px] border-gray-100">

                <div className="text-center">
                  <p className="text-3xl font-semibold text-gray-400">
                    0
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    Responses
                  </p>
                </div>

              </div>

              <p className="mt-5 text-xs text-gray-400">
                Waiting for guest responses
              </p>

            </div>
          )}

          {/* RSVP LEGEND */}

          <div className="grid grid-cols-3 gap-3">

            {rsvpData.map((item) => (
              <div
                key={item.name}
                className="rounded-xl bg-gray-50 p-3 text-center"
              >

                <div className="flex items-center justify-center gap-2">

                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: item.color,
                    }}
                  />

                  <p className="text-[11px] text-gray-500">
                    {item.name}
                  </p>

                </div>

                <p className="mt-2 text-xl font-semibold text-gray-800">
                  {item.value}
                </p>

              </div>
            ))}

          </div>

        </article>

        {/* INVITATION STATUS CHART */}

        <article className="min-w-0 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">

          <div className="flex items-start justify-between gap-3">

            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Invitation Status
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                Distribution of your invitations
              </p>
            </div>

            <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
              <Mail size={20} />
            </div>

          </div>

          <div className="mt-6 h-[260px] min-w-0">

            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
            >
              <BarChart
                data={invitationData}
                margin={{
                  top: 10,
                  right: 10,
                  left: -20,
                  bottom: 5,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#F1F5F9"
                />

                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: "#6B7280",
                    fontSize: 12,
                  }}
                />

                <YAxis
                  allowDecimals={false}
                  domain={[
                    0,
                    Math.max(
                      1,
                      draftCount,
                      publishedCount,
                      archivedCount
                    ),
                  ]}
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: "#9CA3AF",
                    fontSize: 11,
                  }}
                />

                <Tooltip
                  cursor={{
                    fill: "#F5F3FF",
                  }}
                />

                <Bar
                  dataKey="count"
                  name="Invitations"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={65}
                  isAnimationActive={false}
                >
                  {invitationData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                    />
                  ))}
                </Bar>

              </BarChart>
            </ResponsiveContainer>

          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-violet-50 p-4">

            <p className="text-sm font-medium text-violet-700">
              Total Invitations
            </p>

            <p className="text-xl font-semibold text-violet-700">
              {totalInvitations}
            </p>

          </div>

        </article>

      </section>

      {/* ============================================= */}
      {/* ATTENDANCE SUMMARY */}
      {/* ============================================= */}

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

        <article className="rounded-2xl border border-emerald-100 bg-white p-5">

          <CheckCircle2
            size={24}
            className="text-emerald-500"
          />

          <p className="mt-4 text-sm text-gray-500">
            Attending Responses
          </p>

          <h3 className="mt-2 text-3xl font-semibold text-gray-900">
            {attendingCount}
          </h3>

        </article>

        <article className="rounded-2xl border border-amber-100 bg-white p-5">

          <Clock
            size={24}
            className="text-amber-500"
          />

          <p className="mt-4 text-sm text-gray-500">
            Maybe Attending
          </p>

          <h3 className="mt-2 text-3xl font-semibold text-gray-900">
            {maybeCount}
          </h3>

        </article>

        <article className="rounded-2xl border border-red-100 bg-white p-5">

          <XCircle
            size={24}
            className="text-red-500"
          />

          <p className="mt-4 text-sm text-gray-500">
            Declined Responses
          </p>

          <h3 className="mt-2 text-3xl font-semibold text-gray-900">
            {declinedCount}
          </h3>

        </article>

        <article className="rounded-2xl border border-violet-100 bg-white p-5">

          <Users
            size={24}
            className="text-violet-500"
          />

          <p className="mt-4 text-sm text-gray-500">
            RSVP Acceptance Rate
          </p>

          <h3 className="mt-2 text-3xl font-semibold text-gray-900">
            {attendanceRate}%
          </h3>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-violet-100">

            <div
              className="h-full rounded-full bg-violet-500 transition-all"
              style={{
                width: `${attendanceRate}%`,
              }}
            />

          </div>

        </article>

      </section>

      {/* ============================================= */}
      {/* RECENT INVITATIONS */}
      {/* ============================================= */}

      <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Recent Invitations
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Your recently updated invitations
            </p>
          </div>

          <Link
            href="/dashboard/invitations"
            className="inline-flex items-center gap-2 text-sm font-semibold text-violet-600 hover:text-violet-800"
          >
            View All
            <ArrowRight size={16} />
          </Link>

        </div>

        {recentInvitations.length === 0 ? (
          <div className="py-14 text-center">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-violet-50">

              <Mail
                size={34}
                className="text-violet-400"
              />

            </div>

            <h3 className="mt-5 text-lg font-semibold text-gray-800">
              No Invitations Yet
            </h3>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-gray-500">
              Start creating beautiful invitations
              for your special occasions.
            </p>

            <Link
              href="/dashboard/create"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white"
            >
              <Plus size={17} />
              Create Invitation
            </Link>

          </div>
        ) : (
          <div className="mt-6 divide-y divide-gray-100">

            {recentInvitations.map((invitation) => {
              const template = templates.find(
                (item) =>
                  item.id === invitation.templateId
              );

              const invitationRSVPs =
                myResponses.filter(
                  (item) =>
                    item.invitationId === invitation.id
                ).length;

              return (
                <article
                  key={invitation.id}
                  className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center"
                >

                  {/* INVITATION THUMBNAIL */}

                  <div
                    className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor:
                        invitation.design.backgroundColor ?? undefined,
                      color:
                        invitation.design.primaryColor ?? undefined,
                    }}
                  >
                    <Mail size={30} />
                  </div>

                  {/* INVITATION DETAILS */}

                  <div className="min-w-0 flex-1">

                    <h3 className="truncate text-sm font-semibold text-gray-900">
                      {invitation.details.title ||
                        "Untitled Invitation"}
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      {template?.name ||
                        "Custom Template"}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-4">

                      <span className="flex items-center gap-1.5 text-xs text-gray-500">
                        <CalendarDays size={14} />

                        {formatDate(
                          invitation.details.date
                        )}
                      </span>

                      <span className="flex items-center gap-1.5 text-xs text-gray-500">
                        <MapPin size={14} />

                        {invitation.details.venue ||
                          "No venue"}
                      </span>

                      <span className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Users size={14} />

                        {invitationRSVPs} RSVPs
                      </span>

                    </div>

                  </div>

                  {/* STATUS */}

                  <span
                    className={`self-start rounded-full px-3 py-1.5 text-xs font-medium capitalize sm:self-auto ${
                      statusStyles[invitation.status]
                    }`}
                  >
                    {invitation.status}
                  </span>

                  {/* ACTION */}

                  {invitation.status === "draft" ? (
                    <Link
                      href={`/dashboard/create?id=${encodeURIComponent(
                        invitation.id
                      )}`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-100 px-4 py-2.5 text-xs font-medium text-violet-600 transition hover:bg-violet-50"
                    >
                      <Pencil size={14} />
                      Edit
                    </Link>
                  ) : invitation.status === "published" ? (
                    <Link
                      href="/dashboard/invitations"
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-100 px-4 py-2.5 text-xs font-medium text-violet-600 transition hover:bg-violet-50"
                    >
                      Manage public link
                      <ArrowUpRight size={14} />
                    </Link>
                  ) : (
                    <Link
                      href="/dashboard/invitations"
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-xs text-gray-600"
                    >
                      <Archive size={14} />
                      Manage
                    </Link>
                  )}

                </article>
              );
            })}

          </div>
        )}

      </section>

      {/* ============================================= */}
      {/* RECENT GUEST RESPONSES */}
      {/* ============================================= */}

      <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">

        <div className="flex items-center justify-between gap-4">

          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Recent Guest Responses
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Latest RSVP activity
            </p>
          </div>

          <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
            <MessageSquare size={20} />
          </div>

        </div>

        {recentResponses.length === 0 ? (
          <div className="py-12 text-center">

            <Users
              size={40}
              className="mx-auto text-gray-300"
            />

            <h3 className="mt-4 text-sm font-semibold text-gray-600">
              No Guest Responses Yet
            </h3>

            <p className="mt-2 text-xs text-gray-400">
              RSVP responses will appear here
              when guests respond.
            </p>

          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">

            <table className="w-full min-w-[650px] text-left">

              <thead>
                <tr className="border-b border-gray-100 text-xs text-gray-500">

                  <th className="px-3 py-4 font-medium">
                    Guest
                  </th>

                  <th className="px-3 py-4 font-medium">
                    Invitation
                  </th>

                  <th className="px-3 py-4 font-medium">
                    Response
                  </th>

                  <th className="px-3 py-4 font-medium">
                    Guests
                  </th>

                  <th className="px-3 py-4 font-medium">
                    Reminder Consent
                  </th>

                </tr>
              </thead>

              <tbody>

                {recentResponses.map((response) => {
                  const invitation =
                    myInvitations.find(
                      (item) =>
                        item.id === response.invitationId
                    );

                  return (
                    <tr
                      key={response.id}
                      className="border-b border-gray-50 text-sm last:border-none"
                    >

                      <td className="px-3 py-4">

                        <div className="flex items-center gap-3">

                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700">

                            {response.guestName
                              .charAt(0)
                              .toUpperCase() || "G"}

                          </div>

                          <div>
                            <p className="font-medium text-gray-800">
                              {response.guestName}
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                              {response.phone
                                ? `+91 ${response.phone}`
                                : "No phone number"}
                            </p>
                          </div>

                        </div>

                      </td>

                      <td className="px-3 py-4 text-xs text-gray-600">
                        {invitation?.details.title ||
                          "Invitation"}
                      </td>

                      <td className="px-3 py-4">

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize ${
                            response.status === "attending"
                              ? "bg-emerald-50 text-emerald-700"
                              : response.status === "maybe"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-red-50 text-red-700"
                          }`}
                        >
                          {response.status}
                        </span>

                      </td>

                      <td className="px-3 py-4 text-gray-700">
                        {response.guestCount}
                      </td>

                      <td className="px-3 py-4">

                        <span
                          className={`text-xs font-medium ${
                            response.reminderConsent
                              ? "text-emerald-600"
                              : "text-gray-400"
                          }`}
                        >
                          {response.reminderConsent
                            ? "Subscribed"
                            : "Not subscribed"}
                        </span>

                      </td>

                    </tr>
                  );
                })}

              </tbody>

            </table>

          </div>
        )}

      </section>

      {/* ============================================= */}
      {/* QUICK ACTIONS */}
      {/* ============================================= */}

      <section>

        <h2 className="text-xl font-semibold text-gray-900">
          Quick Actions
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Everything you need to manage your
          celebrations.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">

          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                key={action.title}
                href={action.href}
                className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:border-violet-200 hover:shadow-md"
              >

                <div className="flex items-center justify-between">

                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${action.color}`}
                  >
                    <Icon size={23} />
                  </div>

                  <ArrowUpRight
                    size={19}
                    className="text-gray-300 transition group-hover:text-violet-600"
                  />

                </div>

                <h3 className="mt-5 text-sm font-semibold text-gray-900">
                  {action.title}
                </h3>

                <p className="mt-2 text-xs leading-6 text-gray-500">
                  {action.description}
                </p>

              </Link>
            );
          })}

        </div>

      </section>

      {/* ============================================= */}
      {/* DEVELOPMENT NOTICE */}
      {/* ============================================= */}

      <section className="flex items-start gap-4 rounded-2xl border border-violet-100 bg-violet-50 p-5">

        <Sparkles
          size={22}
          className="mt-1 shrink-0 text-violet-600"
        />

        <div>

          <h3 className="text-sm font-semibold text-violet-800">
            Invite Studio — Development Mode
          </h3>

          <p className="mt-2 text-xs leading-6 text-violet-600">
            Invitations and guest responses are
            currently stored in your browser.
            Public invitation access, cloud storage
            and automated reminder delivery will
            become available after backend integration.
          </p>

        </div>

      </section>

    </main>
  );
}