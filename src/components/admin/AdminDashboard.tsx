"use client";

import { useState } from "react";

import {
  Users,
  Mail,
  Globe,
  FileText,
  UserCheck,
  Bell,
  Archive,
  LayoutTemplate,
  Search,
  ShieldCheck,
  ChartNoAxesCombined,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  type LucideIcon,
} from "lucide-react";

import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import { toast } from "sonner";

import AdminSidebar from "./AdminSidebar";
import PermissionGuard from "./PermissionGuard";

import { useWorkspaceRecords } from "@/hooks/useWorkspaceRecords";
import { createClient } from "@/lib/supabase/client";
import { useAdminStore } from "@/stores/admin.store";

import ManagementPanel from "./ManagementPanel";

import {
  hasPermission,
  getRoleLabel,
  canModerateInvitations,
} from "@/lib/auth/permissions";

import type { AdminSection } from "@/types/admin";

const COLORS = [
  "#8B5CF6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#3B82F6",
];

const sectionTitles: Record<AdminSection, string> = {
  overview: "Platform Overview",
  analytics: "Platform Analytics",
  users: "User Management",
  invitations: "Invitation Management",
  templates: "Template Management",
  guests: "Guest Management",
  reminders: "Reminder Management",
  audit: "Audit Logs",
};

interface StatCardProps {
  title: string;
  value: number | string;
  description: string;
  icon: LucideIcon;
  color: string;
  background: string;
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
  background,
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">

      <div className="flex items-center justify-between">

        <div
          className="flex h-12 w-12 items-center justify-center rounded-xl"
          style={{ backgroundColor: background }}
        >
          <Icon
            className="h-6 w-6"
            style={{ color }}
          />
        </div>

      </div>

      <p className="mt-5 text-sm font-medium text-gray-500">
        {title}
      </p>

      <h3 className="mt-2 text-3xl font-bold text-gray-900">
        {value}
      </h3>

      <p className="mt-2 text-xs text-gray-400">
        {description}
      </p>

    </div>
  );
}

function EmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center rounded-xl bg-gray-50 p-6 text-center">

      <LayoutTemplate className="mb-3 h-9 w-9 text-gray-300" />

      <p className="text-sm text-gray-500">
        {message}
      </p>

    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const styles: Record<string, string> = {
    published: "bg-emerald-100 text-emerald-700",
    draft: "bg-amber-100 text-amber-700",
    archived: "bg-gray-100 text-gray-600",
    attending: "bg-emerald-100 text-emerald-700",
    maybe: "bg-amber-100 text-amber-700",
    declined: "bg-red-100 text-red-700",
    scheduled: "bg-blue-100 text-blue-700",
    sent: "bg-emerald-100 text-emerald-700",
    failed: "bg-red-100 text-red-700",
    cancelled: "bg-gray-100 text-gray-600",
    active: "bg-emerald-100 text-emerald-700",
    disabled: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        styles[status] ??
        "bg-gray-100 text-gray-600"
      }`}
    >
      {status}
    </span>
  );
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export default function AdminDashboard() {
  const [section, setSection] =
    useState<AdminSection>("overview");

  const [search, setSearch] = useState("");

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [category, setCategory] = useState("all");

  const admin = useAdminStore(
    (state) => state.admin
  );





  const { invitations, responses, reminders, auditLogs, refresh } = useWorkspaceRecords(true);

  if (!admin) {
    return null;
  }

  const published = invitations.filter(
    (item) => item.status === "published"
  );

  const drafts = invitations.filter(
    (item) => item.status === "draft"
  );

  const archived = invitations.filter(
    (item) => item.status === "archived"
  );

  const validInvitationIds = new Set(
    invitations.map((item) => item.id)
  );

  const validResponses = responses.filter(
    (item) => validInvitationIds.has(item.invitationId)
  );

  const validReminders = reminders.filter(
    (item) => validInvitationIds.has(item.invitationId)
  );

  const attending = validResponses.filter(
    (item) => item.status === "attending"
  );

  const maybe = validResponses.filter(
    (item) => item.status === "maybe"
  );

  const declined = validResponses.filter(
    (item) => item.status === "declined"
  );

  const confirmedGuests = attending.reduce(
    (total, item) => total + item.guestCount,
    0
  );

  const scheduledReminders = validReminders.filter(
    (item) => item.status === "scheduled"
  );

  const ownerIds = [
    ...new Set(
      invitations.map((item) => item.ownerId)
    ),
  ];

  const categoryDefinitions = [
    { id: "wedding", name: "Wedding" },
    { id: "birthday", name: "Birthday" },
    { id: "engagement", name: "Engagement" },
    { id: "celebration", name: "Celebration" },
  ];

  const filteredAnalytics = invitations.filter(
    (item) => {
      const created = Date.parse(item.createdAt);

      const start = dateFrom
        ? Date.parse(`${dateFrom}T00:00:00+05:30`)
        : -Infinity;

      const end = dateTo
        ? Date.parse(`${dateTo}T23:59:59.999+05:30`)
        : Infinity;

      const matchesDate =
        created >= start && created <= end;

      const matchesCategory =
        category === "all" ||
        item.category === category;

      return matchesDate && matchesCategory;
    }
  );

  const analyticsInvitations =
    section === "analytics"
      ? filteredAnalytics
      : invitations;

  const analyticsIds = new Set(
    analyticsInvitations.map((item) => item.id)
  );

  const analyticsResponses = validResponses.filter(
    (item) => analyticsIds.has(item.invitationId)
  );

  const categoryData = categoryDefinitions.map(
    (item) => ({
      name: item.name,

      invitations: analyticsInvitations.filter(
        (invitation) =>
          invitation.category === item.id
      ).length,

      published: analyticsInvitations.filter(
        (invitation) =>
          invitation.category === item.id &&
          invitation.status === "published"
      ).length,
    })
  );

  const statusData = [
    {
      name: "Draft",
      value: analyticsInvitations.filter(
        (item) => item.status === "draft"
      ).length,
    },
    {
      name: "Published",
      value: analyticsInvitations.filter(
        (item) => item.status === "published"
      ).length,
    },
    {
      name: "Archived",
      value: analyticsInvitations.filter(
        (item) => item.status === "archived"
      ).length,
    },
  ];

  const rsvpData = [
    {
      name: "Attending",
      value: analyticsResponses.filter(
        (item) => item.status === "attending"
      ).length,
    },
    {
      name: "Maybe",
      value: analyticsResponses.filter(
        (item) => item.status === "maybe"
      ).length,
    },
    {
      name: "Declined",
      value: analyticsResponses.filter(
        (item) => item.status === "declined"
      ).length,
    },
  ];

  const monthlyCounts: Record<string, number> = {};

  analyticsInvitations.forEach((item) => {
    const date = new Date(item.createdAt);

    if (Number.isNaN(date.getTime())) return;

    const month = new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      timeZone: "Asia/Kolkata",
    }).format(date);

    monthlyCounts[month] =
      (monthlyCounts[month] ?? 0) + 1;
  });

  const trendData = Object.entries(monthlyCounts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({
      month,
      invitations: count,
    }));

  const publicationRate = invitations.length
    ? Math.round(
        (published.length / invitations.length) * 100
      )
    : 0;

  const acceptanceRate = validResponses.length
    ? Math.round(
        (attending.length / validResponses.length) * 100
      )
    : 0;

  const query = search.trim().toLowerCase();

  const filteredInvitations = invitations.filter(
    (item) =>
      [
        item.details.title,
        item.details.hostName,
        item.category,
        item.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
  );

  const filteredGuests = validResponses.filter(
    (item) =>
      [
        item.guestName,
        item.phone,
        item.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
  );

  const filteredReminders = validReminders.filter(
    (item) =>
      [
        item.title,
        item.channel,
        item.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
  );

  const filteredAuditLogs = auditLogs.filter(
    (item) =>
      [
        item.action,
        item.target,
        item.description,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
  );

  function changeSection(next: AdminSection) {
    if (!admin || !hasPermission(admin.role, next)) {
      toast.error("Access denied.");
      return;
    }

    setSearch("");
    setSection(next);
  }

  async function handleUnpublish(id: string) {
    if (
      !admin ||
      !canModerateInvitations(admin.role)
    ) {
      toast.error("Access denied.");
      return;
    }

    if (
      !window.confirm(
        "Unpublish this invitation?"
      )
    ) {
      return;
    }

    const { error } = await createClient().rpc("moderate_invitation", { p_event_id: id });
    if (error) {
      toast.error("Unable to unpublish the invitation.");
      return;
    }
    await refresh();
    toast.success("Invitation unpublished.");
  }

  const showSearch = [
    "invitations",
    "guests",
    "reminders",
    "audit",
  ].includes(section);

  return (
    <div className="min-h-screen bg-[#F8F7FC] lg:flex">

      <AdminSidebar
        active={section}
        onChange={changeSection}
      />

      <main className="min-w-0 flex-1 p-4 md:p-6 xl:p-8">

        {/* Header */}

        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">

          <div>

            <p className="text-sm font-semibold text-violet-600">
              INVITE STUDIO ADMIN
            </p>

            <h1 className="mt-2 text-2xl font-bold text-gray-900 md:text-3xl">
              {sectionTitles[section]}
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Welcome, {admin.name}
            </p>

          </div>

          <div className="flex items-center gap-2 rounded-xl border border-violet-100 bg-white px-4 py-3">

            <ShieldCheck className="h-5 w-5 text-violet-600" />

            <span className="text-sm font-medium text-violet-700">
              {getRoleLabel(admin.role)}
            </span>

          </div>

        </header>

        {/* Data source notice */}

        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

          <div>

            <p className="text-sm font-semibold text-amber-800">
              Local development data
            </p>

            <p className="mt-1 text-xs leading-relaxed text-amber-700">
              Authentication is connected to Supabase.
              Invitation and guest statistics come from Supabase.
            </p>

          </div>

        </div>

        {/* Search */}

        {showSearch && (
          <div className="relative mb-6 max-w-md">

            <Search className="absolute left-4 top-3.5 h-5 w-5 text-gray-400" />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder={`Search ${section}...`}
              className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-12 pr-4 text-sm outline-none focus:border-violet-500"
            />

          </div>
        )}

        <PermissionGuard section={section}>

          {/* Overview */}

          {section === "overview" && (
            <>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">

                <StatCard
                  title="Invitation Owners"
                  value={ownerIds.length}
                  description="Customers with invitations"
                  icon={Users}
                  color="#7C3AED"
                  background="#EDE9FE"
                />

                <StatCard
                  title="Total Invitations"
                  value={invitations.length}
                  description="All invitations"
                  icon={Mail}
                  color="#2563EB"
                  background="#DBEAFE"
                />

                <StatCard
                  title="Published"
                  value={published.length}
                  description="Published invitations"
                  icon={Globe}
                  color="#059669"
                  background="#D1FAE5"
                />

                <StatCard
                  title="Draft Invitations"
                  value={drafts.length}
                  description="Invitations in progress"
                  icon={FileText}
                  color="#D97706"
                  background="#FEF3C7"
                />

                <StatCard
                  title="Guest Responses"
                  value={validResponses.length}
                  description="Total RSVP responses"
                  icon={UserCheck}
                  color="#DB2777"
                  background="#FCE7F3"
                />

                <StatCard
                  title="Confirmed Guests"
                  value={confirmedGuests}
                  description="Guests marked as attending"
                  icon={CheckCircle2}
                  color="#059669"
                  background="#D1FAE5"
                />

                <StatCard
                  title="Scheduled Reminders"
                  value={scheduledReminders.length}
                  description="Locally scheduled notifications"
                  icon={Bell}
                  color="#0891B2"
                  background="#CFFAFE"
                />

                <StatCard
                  title="Archived Invitations"
                  value={archived.length}
                  description="Archived events"
                  icon={Archive}
                  color="#64748B"
                  background="#F1F5F9"
                />

              </div>

              {/* Performance metrics */}

              <div className="mt-6 grid gap-4 md:grid-cols-2">

                <div className="rounded-2xl bg-white p-6 shadow-sm">

                  <p className="text-sm text-gray-500">
                    Publication Rate
                  </p>

                  <h3 className="mt-3 text-3xl font-bold text-violet-700">
                    {publicationRate}%
                  </h3>

                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-violet-100">

                    <div
                      className="h-full rounded-full bg-violet-600"
                      style={{
                        width: `${publicationRate}%`,
                      }}
                    />

                  </div>

                  <p className="mt-3 text-xs text-gray-400">
                    Published invitations / total invitations
                  </p>

                </div>

                <div className="rounded-2xl bg-white p-6 shadow-sm">

                  <p className="text-sm text-gray-500">
                    RSVP Acceptance Rate
                  </p>

                  <h3 className="mt-3 text-3xl font-bold text-emerald-600">
                    {acceptanceRate}%
                  </h3>

                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-emerald-100">

                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{
                        width: `${acceptanceRate}%`,
                      }}
                    />

                  </div>

                  <p className="mt-3 text-xs text-gray-400">
                    Attending responses / total responses
                  </p>

                </div>

              </div>

            </>
          )}

          {/* Analytics Filters */}

          {section === "analytics" && (
            <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm">

              <div className="mb-5 flex items-center gap-2">

                <CalendarDays className="h-5 w-5 text-violet-600" />

                <h2 className="font-semibold text-gray-900">
                  Analytics Filters
                </h2>

              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <div>

                  <label
                    htmlFor="date-from"
                    className="mb-2 block text-sm text-gray-500"
                  >
                    From date
                  </label>

                  <input
                    id="date-from"
                    type="date"
                    value={dateFrom}
                    max={dateTo || undefined}
                    onChange={(event) =>
                      setDateFrom(event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 p-3 text-sm"
                  />

                </div>

                <div>

                  <label
                    htmlFor="date-to"
                    className="mb-2 block text-sm text-gray-500"
                  >
                    To date
                  </label>

                  <input
                    id="date-to"
                    type="date"
                    value={dateTo}
                    min={dateFrom || undefined}
                    onChange={(event) =>
                      setDateTo(event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 p-3 text-sm"
                  />

                </div>

                <div>

                  <label
                    htmlFor="category"
                    className="mb-2 block text-sm text-gray-500"
                  >
                    Event category
                  </label>

                  <select
                    id="category"
                    value={category}
                    onChange={(event) =>
                      setCategory(event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 p-3 text-sm"
                  >

                    <option value="all">
                      All Categories
                    </option>

                    {categoryDefinitions.map((item) => (
                      <option
                        key={item.id}
                        value={item.id}
                      >
                        {item.name}
                      </option>
                    ))}

                  </select>

                </div>

                <div className="flex items-end">

                  <button
                    type="button"
                    onClick={() => {
                      setDateFrom("");
                      setDateTo("");
                      setCategory("all");
                    }}
                    className="w-full rounded-xl bg-violet-100 p-3 text-sm font-semibold text-violet-700 hover:bg-violet-200"
                  >
                    Reset Filters
                  </button>

                </div>

              </div>

              <p className="mt-4 text-sm text-gray-500">
                Matching invitations:{" "}
                {filteredAnalytics.length}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Date filters apply to invitation creation dates.
              </p>

            </div>
          )}

          {/* Analytics Charts */}

          {(section === "overview" ||
            section === "analytics") && (
            <>

              <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm">

                <div className="mb-5 flex items-center gap-3">

                  <ChartNoAxesCombined className="h-5 w-5 text-violet-600" />

                  <div>

                    <h2 className="font-semibold text-gray-900">
                      Invitation Category Analytics
                    </h2>

                    <p className="mt-1 text-xs text-gray-500">
                      Total and published invitations by category
                    </p>

                  </div>

                </div>

                {analyticsInvitations.length === 0 ? (
                  <EmptyState message="Create invitations to see category analytics." />
                ) : (
                  <div className="h-[320px] min-w-0">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <BarChart data={categoryData}>

                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#E5E7EB"
                        />

                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11 }}
                        />

                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11 }}
                        />

                        <Tooltip />
                        <Legend />

                        <Bar
                          dataKey="invitations"
                          name="Total Invitations"
                          fill="#8B5CF6"
                          radius={[6, 6, 0, 0]}
                        />

                        <Bar
                          dataKey="published"
                          name="Published"
                          fill="#10B981"
                          radius={[6, 6, 0, 0]}
                        />

                      </BarChart>

                    </ResponsiveContainer>

                  </div>
                )}

              </div>

              <div className="mt-6 grid gap-6 xl:grid-cols-2">

                {/* Invitation Status Chart */}

                <div className="rounded-2xl bg-white p-5 shadow-sm">

                  <h2 className="font-semibold text-gray-900">
                    Invitation Status
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Draft, published and archived distribution
                  </p>

                  {analyticsInvitations.length === 0 ? (
                    <EmptyState message="No invitation status data available." />
                  ) : (
                    <div className="h-[280px]">

                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >

                        <PieChart>

                          <Pie
                            data={statusData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={65}
                            outerRadius={95}
                            paddingAngle={3}
                          >

                            {statusData.map((item, index) => (
                              <Cell
                                key={item.name}
                                fill={COLORS[index]}
                              />
                            ))}

                          </Pie>

                          <Tooltip />
                          <Legend />

                        </PieChart>

                      </ResponsiveContainer>

                    </div>
                  )}

                </div>

                {/* RSVP Chart */}

                <div className="rounded-2xl bg-white p-5 shadow-sm">

                  <h2 className="font-semibold text-gray-900">
                    Guest RSVP Analytics
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Guest response distribution
                  </p>

                  {analyticsResponses.length === 0 ? (
                    <EmptyState message="No guest responses available." />
                  ) : (
                    <div className="h-[280px]">

                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >

                        <PieChart>

                          <Pie
                            data={rsvpData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={65}
                            outerRadius={95}
                            paddingAngle={3}
                          >

                            {rsvpData.map((item, index) => (
                              <Cell
                                key={item.name}
                                fill={[
                                  "#10B981",
                                  "#F59E0B",
                                  "#EF4444",
                                ][index]}
                              />
                            ))}

                          </Pie>

                          <Tooltip />
                          <Legend />

                        </PieChart>

                      </ResponsiveContainer>

                    </div>
                  )}

                </div>

              </div>

              {/* Monthly Trends */}

              <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm">

                <h2 className="font-semibold text-gray-900">
                  Monthly Invitation Trends
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Invitation creation by recorded month
                </p>

                {trendData.length === 0 ? (
                  <EmptyState message="Monthly trends will appear when invitations are created." />
                ) : (
                  <div className="mt-5 h-[300px]">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <LineChart data={trendData}>

                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                        />

                        <XAxis dataKey="month" />

                        <YAxis allowDecimals={false} />

                        <Tooltip />

                        <Line
                          type="monotone"
                          dataKey="invitations"
                          name="Invitations Created"
                          stroke="#8B5CF6"
                          strokeWidth={3}
                          dot={{ r: 4 }}
                        />

                      </LineChart>

                    </ResponsiveContainer>

                  </div>
                )}

              </div>

            </>
          )}

          {/* Recent Invitations */}

          {section === "overview" && (
            <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm">

              <div className="mb-5 flex items-center justify-between">

                <h2 className="font-semibold text-gray-900">
                  Recent Invitations
                </h2>

                <button
                  type="button"
                  onClick={() =>
                    changeSection("invitations")
                  }
                  className="text-sm font-semibold text-violet-600"
                >
                  View All
                </button>

              </div>

              {invitations.length === 0 ? (
                <EmptyState message="No invitations created yet." />
              ) : (
                <div className="overflow-x-auto">

                  <table className="w-full text-left text-sm">

                    <thead className="bg-gray-50 text-gray-500">

                      <tr>
                        <th className="p-4">Event</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Created</th>
                      </tr>

                    </thead>

                    <tbody>

                      {[...invitations]
                        .sort(
                          (a, b) =>
                            Date.parse(b.createdAt) -
                            Date.parse(a.createdAt)
                        )
                        .slice(0, 5)
                        .map((item) => (
                          <tr
                            key={item.id}
                            className="border-b border-gray-100"
                          >

                            <td className="p-4 font-medium">
                              {item.details.title}
                            </td>

                            <td className="p-4 capitalize">
                              {item.category}
                            </td>

                            <td className="p-4">
                              <StatusBadge
                                status={item.status}
                              />
                            </td>

                            <td className="p-4">
                              {formatDate(item.createdAt)}
                            </td>

                          </tr>
                        ))}

                    </tbody>

                  </table>

                </div>
              )}

            </div>
          )}

          {section === "users" && <ManagementPanel key="users" section="users" />}

          {/* Invitations */}

          {section === "invitations" && (
            <div className="rounded-2xl bg-white p-5 shadow-sm">

              <h2 className="mb-5 font-semibold">
                All Local Invitations ({filteredInvitations.length})
              </h2>

              {filteredInvitations.length === 0 ? (
                <EmptyState message="No invitations found." />
              ) : (
                <div className="overflow-x-auto">

                  <table className="w-full text-left text-sm">

                    <thead className="bg-gray-50">

                      <tr>
                        <th className="p-4">Event</th>
                        <th className="p-4">Host</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Actions</th>
                      </tr>

                    </thead>

                    <tbody>

                      {filteredInvitations.map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-gray-100"
                        >

                          <td className="p-4 font-medium">
                            {item.details.title}
                          </td>

                          <td className="p-4">
                            {item.details.hostName}
                          </td>

                          <td className="p-4 capitalize">
                            {item.category}
                          </td>

                          <td className="p-4">
                            <StatusBadge
                              status={item.status}
                            />
                          </td>

                          <td className="p-4">

                            {item.status === "published" &&
                            canModerateInvitations(admin.role) ? (

                              <button
                                type="button"
                                onClick={() =>
                                  void handleUnpublish(item.id)
                                }
                                className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                              >
                                Unpublish
                              </button>

                            ) : (
                              <span className="text-gray-400">
                                —
                              </span>
                            )}

                          </td>

                        </tr>
                      ))}

                    </tbody>

                  </table>

                </div>
              )}

            </div>
          )}

          {section === "templates" && <ManagementPanel key="templates" section="templates" />}

          {/* Guests */}

          {section === "guests" && (
            <>

              <div className="mb-6 grid gap-4 sm:grid-cols-3">

                <StatCard
                  title="Attending Responses"
                  value={attending.length}
                  description="Accepted invitations"
                  icon={UserCheck}
                  color="#059669"
                  background="#D1FAE5"
                />

                <StatCard
                  title="Maybe"
                  value={maybe.length}
                  description="Undecided responses"
                  icon={Users}
                  color="#D97706"
                  background="#FEF3C7"
                />

                <StatCard
                  title="Declined"
                  value={declined.length}
                  description="Declined responses"
                  icon={Users}
                  color="#DC2626"
                  background="#FEE2E2"
                />

              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm">

                <h2 className="mb-5 font-semibold">
                  Guest Responses ({filteredGuests.length})
                </h2>

                {filteredGuests.length === 0 ? (
                  <EmptyState message="No guest responses found." />
                ) : (
                  <div className="overflow-x-auto">

                    <table className="w-full text-left text-sm">

                      <thead className="bg-gray-50">

                        <tr>
                          <th className="p-4">Guest</th>
                          <th className="p-4">Event</th>
                          <th className="p-4">Status</th>
                          <th className="p-4">Guest Count</th>
                          <th className="p-4">Consent</th>
                        </tr>

                      </thead>

                      <tbody>

                        {filteredGuests.map((item) => (
                          <tr
                            key={item.id}
                            className="border-b border-gray-100"
                          >

                            <td className="p-4 font-medium">
                              {item.guestName}
                            </td>

                            <td className="p-4">

                              {invitations.find(
                                (invitation) =>
                                  invitation.id ===
                                  item.invitationId
                              )?.details.title ?? "Unknown"}

                            </td>

                            <td className="p-4">
                              <StatusBadge
                                status={item.status}
                              />
                            </td>

                            <td className="p-4">
                              {item.guestCount}
                            </td>

                            <td className="p-4">
                              {item.reminderConsent
                                ? "Opted in"
                                : "Not opted in"}
                            </td>

                          </tr>
                        ))}

                      </tbody>

                    </table>

                  </div>
                )}

              </div>

            </>
          )}

          {/* Reminders */}

          {section === "reminders" && (
            <div className="rounded-2xl bg-white p-5 shadow-sm">

              <h2 className="mb-5 font-semibold">
                Local Reminders ({filteredReminders.length})
              </h2>

              {filteredReminders.length === 0 ? (
                <EmptyState message="No reminders scheduled." />
              ) : (
                <div className="overflow-x-auto">

                  <table className="w-full text-left text-sm">

                    <thead className="bg-gray-50">

                      <tr>
                        <th className="p-4">Reminder</th>
                        <th className="p-4">Channel</th>
                        <th className="p-4">Scheduled</th>
                        <th className="p-4">Status</th>
                      </tr>

                    </thead>

                    <tbody>

                      {filteredReminders.map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-gray-100"
                        >

                          <td className="p-4 font-medium">
                            {item.title}
                          </td>

                          <td className="p-4 capitalize">
                            {item.channel}
                          </td>

                          <td className="p-4">
                            {formatDate(item.scheduledAt)}
                          </td>

                          <td className="p-4">
                            <StatusBadge
                              status={item.status}
                            />
                          </td>

                        </tr>
                      ))}

                    </tbody>

                  </table>

                </div>
              )}

            </div>
          )}

          {/* Audit Logs */}

          {section === "audit" && (
            <div className="rounded-2xl bg-white p-5 shadow-sm">

              <h2 className="mb-2 font-semibold">
                Administrator Activity
              </h2>

              <p className="mb-5 text-xs text-gray-500">
                Recent moderation activity.
              </p>

              {filteredAuditLogs.length === 0 ? (
                <EmptyState message="No administrator activity recorded." />
              ) : (
                <div className="space-y-4">

                  {filteredAuditLogs.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-4 rounded-xl border border-gray-100 p-4"
                    >

                      <div className="rounded-xl bg-violet-100 p-3">

                        <ShieldCheck className="h-5 w-5 text-violet-600" />

                      </div>

                      <div className="min-w-0 flex-1">

                        <h3 className="text-sm font-semibold text-gray-900">
                          {item.action.replaceAll("_", " ")}
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                          {item.description}
                        </p>

                        <p className="mt-2 break-all text-xs text-gray-400">
                          Target: {item.target}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          {formatDate(item.createdAt)}
                        </p>

                      </div>

                    </div>
                  ))}

                </div>
              )}

            </div>
          )}

        </PermissionGuard>

      </main>

    </div>
  );
}
