"use client";

import { useState } from "react";

import {
  Users,
  UserCheck,
  Search,
  Download,
  CheckCircle2,
  Clock,
  XCircle,
  Bell,
  MessageSquare,
  X,
} from "lucide-react";

import { toast } from "sonner";

import { useWorkspaceRecords } from "@/hooks/useWorkspaceRecords";
import { useAuthStore } from "@/stores/auth.store";

import { downloadCSV } from "@/lib/csv";

import type {
  RSVP,
  RSVPStatus,
} from "@/types/rsvp";

type StatusFilter = "all" | RSVPStatus;

const statusStyles = {
  attending: "bg-emerald-100 text-emerald-700",
  maybe: "bg-amber-100 text-amber-700",
  declined: "bg-red-100 text-red-700",
};

const statusLabels = {
  attending: "Attending",
  maybe: "Maybe",
  declined: "Declined",
};

export default function GuestManagement() {
  const user = useAuthStore((state) => state.user);

  const { invitations, responses } = useWorkspaceRecords();

  const [search, setSearch] = useState("");

  const [invitationFilter, setInvitationFilter] =
    useState("all");

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [consentFilter, setConsentFilter] =
    useState("all");

  const [selectedGuest, setSelectedGuest] =
    useState<RSVP | null>(null);


  // Only show invitations owned by this user.

  const myInvitations = invitations.filter(
    (item) => item.ownerId === user?.id
  );

  const invitationIds = new Set(
    myInvitations.map((item) => item.id)
  );

  const myResponses = responses.filter(
    (response) =>
      invitationIds.has(response.invitationId)
  );

  const eventResponses = myResponses.filter(
    (response) =>
      invitationFilter === "all" ||
      response.invitationId === invitationFilter
  );

  // Search and filters.

  const filteredResponses = eventResponses
    .filter((response) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        response.guestName
          .toLowerCase()
          .includes(query) ||
        response.phone.includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        response.status === statusFilter;

      const hasConsent =
        response.reminderConsent &&
        Boolean(response.phone);

      const matchesConsent =
        consentFilter === "all" ||
        (consentFilter === "yes" && hasConsent) ||
        (consentFilter === "no" && !hasConsent);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesConsent
      );
    })
    .sort(
      (a, b) =>
        Date.parse(b.createdAt) -
        Date.parse(a.createdAt)
    );

  // Analytics.

  const attending = eventResponses.filter(
    (item) => item.status === "attending"
  );

  const maybe = eventResponses.filter(
    (item) => item.status === "maybe"
  );

  const declined = eventResponses.filter(
    (item) => item.status === "declined"
  );

  const confirmedGuests = attending.reduce(
    (total, item) => total + item.guestCount,
    0
  );

  const reminderSubscribers = eventResponses.filter(
    (item) =>
      item.reminderConsent &&
      Boolean(item.phone)
  ).length;

  const stats = [
    {
      label: "Total Responses",
      value: eventResponses.length,
      icon: Users,
      color: "text-violet-600",
      bg: "bg-violet-100",
    },
    {
      label: "Attending",
      value: attending.length,
      icon: CheckCircle2,
      color: "text-emerald-600",
      bg: "bg-emerald-100",
    },
    {
      label: "Maybe",
      value: maybe.length,
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-100",
    },
    {
      label: "Declined",
      value: declined.length,
      icon: XCircle,
      color: "text-red-600",
      bg: "bg-red-100",
    },
    {
      label: "Confirmed Guests",
      value: confirmedGuests,
      icon: UserCheck,
      color: "text-violet-600",
      bg: "bg-violet-100",
    },
    {
      label: "Reminder Opt-ins",
      value: reminderSubscribers,
      icon: Bell,
      color: "text-violet-600",
      bg: "bg-violet-100",
    },
  ];

  function getInvitationTitle(id: string) {
    return (
      myInvitations.find(
        (item) => item.id === id
      )?.details.title || "Invitation"
    );
  }

  function handleExport() {
    if (!filteredResponses.length) {
      toast.error("No guest responses to export");
      return;
    }

    try {
      downloadCSV(
        "kv-studio-guests.csv",
        [
          "Guest Name",
          "Phone",
          "Invitation",
          "Attendance",
          "Guest Count",
          "Message",
          "Reminder Consent",
          "Response Date",
        ],
        filteredResponses.map((response) => [
          response.guestName,
          response.phone
            ? `+91${response.phone}`
            : "",
          getInvitationTitle(
            response.invitationId
          ),
          statusLabels[response.status],
          response.guestCount,
          response.message,
          response.reminderConsent ? "Yes" : "No",
          response.createdAt,
        ])
      );

      toast.success("Guest list exported");
    } catch {
      toast.error("Unable to export guest list");
    }
  }

  return (
    <div className="space-y-7">

      {/* Header */}

      <div data-page="guests" className="studio-page-heading flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Guest Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage guest responses and event attendance.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={!filteredResponses.length}
          className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
        >
          <Download size={18} />
          Export CSV
        </button>

      </div>

      {/* Analytics cards */}

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-3 2xl:grid-cols-6">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article
              key={stat.label}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.bg}`}
              >
                <Icon
                  size={22}
                  className={stat.color}
                />
              </div>

              <p className="mt-4 text-sm text-gray-500">
                {stat.label}
              </p>

              <h2 className="mt-1 text-3xl font-bold text-gray-900">
                {stat.value}
              </h2>
            </article>
          );
        })}

      </section>

      {/* Filters */}

      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">

          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-3.5 text-gray-400"
            />

            <input
              type="search"
              aria-label="Search guests"
              placeholder="Search name or phone"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <select
            aria-label="Filter invitation"
            value={invitationFilter}
            onChange={(event) =>
              setInvitationFilter(event.target.value)
            }
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm"
          >
            <option value="all">
              All Invitations
            </option>

            {myInvitations.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.details.title ||
                  "Untitled Invitation"}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter attendance"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as StatusFilter
              )
            }
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm"
          >
            <option value="all">All Responses</option>
            <option value="attending">Attending</option>
            <option value="maybe">Maybe</option>
            <option value="declined">Declined</option>
          </select>

          <select
            aria-label="Filter reminder consent"
            value={consentFilter}
            onChange={(event) =>
              setConsentFilter(event.target.value)
            }
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm"
          >
            <option value="all">All Consent Statuses</option>
            <option value="yes">Opted In</option>
            <option value="no">Not Opted In</option>
          </select>

        </div>

        <div className="mt-4 flex items-center justify-between">

          <p className="text-sm text-gray-500">
            Showing {filteredResponses.length} responses
          </p>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setInvitationFilter("all");
              setStatusFilter("all");
              setConsentFilter("all");
            }}
            className="text-sm font-medium text-violet-600"
          >
            Clear Filters
          </button>

        </div>

      </section>

      {/* Guest table */}

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

        <div className="border-b border-gray-100 p-5">
          <h2 className="text-lg font-semibold text-gray-900">
            Guest Responses
          </h2>
        </div>

        {filteredResponses.length === 0 ? (

          <div className="px-6 py-20 text-center">

            <Users
              size={48}
              className="mx-auto text-violet-300"
            />

            <h3 className="mt-5 text-lg font-semibold">
              No guest responses found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Responses will appear after guests submit their RSVP.
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full min-w-[900px] text-left text-sm">

              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="p-4">Guest Name</th>
                  <th className="p-4">Invitation</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Attendance</th>
                  <th className="p-4">Guests</th>
                  <th className="p-4">Reminders</th>
                  <th className="p-4">Details</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">

                {filteredResponses.map((guest) => (

                  <tr
                    key={guest.id}
                    className="hover:bg-violet-50/40"
                  >

                    <td className="p-4">

                      <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 font-semibold text-violet-700">
                          {guest.guestName
                            .slice(0, 1)
                            .toUpperCase()}
                        </div>

                        <span className="font-medium text-gray-900">
                          {guest.guestName}
                        </span>

                      </div>

                    </td>

                    <td className="p-4 text-gray-600">
                      {getInvitationTitle(
                        guest.invitationId
                      )}
                    </td>

                    <td className="p-4 text-gray-600">
                      {guest.phone
                        ? `+91 ${guest.phone}`
                        : "Not provided"}
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-medium ${statusStyles[guest.status]}`}
                      >
                        {statusLabels[guest.status]}
                      </span>
                    </td>

                    <td className="p-4 font-semibold">
                      {guest.guestCount}
                    </td>

                    <td className="p-4">

                      {guest.reminderConsent &&
                      guest.phone ? (
                        <span className="text-xs font-medium text-emerald-600">
                          Opted In
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">
                          No consent
                        </span>
                      )}

                    </td>

                    <td className="p-4">

                      <button
                        type="button"
                        onClick={() =>
                          setSelectedGuest(guest)
                        }
                        aria-label={`View ${guest.guestName}`}
                        className="rounded-lg bg-violet-50 p-2.5 text-violet-600 hover:bg-violet-100"
                      >
                        <MessageSquare size={17} />
                      </button>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </section>

      {/* Guest details modal */}

      {selectedGuest && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedGuest(null)}
        >

          <section
            role="dialog"
            aria-modal="true"
            aria-label="Guest details"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="flex items-center justify-between">

              <h2 className="text-xl font-semibold">
                Guest Details
              </h2>

              <button
                type="button"
                aria-label="Close guest details"
                onClick={() => setSelectedGuest(null)}
              >
                <X size={22} />
              </button>

            </div>

            <div className="mt-6 space-y-4 text-sm">

              <p>
                <strong>Name:</strong>{" "}
                {selectedGuest.guestName}
              </p>

              <p>
                <strong>Invitation:</strong>{" "}
                {getInvitationTitle(
                  selectedGuest.invitationId
                )}
              </p>

              <p>
                <strong>Phone:</strong>{" "}
                {selectedGuest.phone
                  ? `+91 ${selectedGuest.phone}`
                  : "Not provided"}
              </p>

              <p>
                <strong>Attendance:</strong>{" "}
                {statusLabels[selectedGuest.status]}
              </p>

              <p>
                <strong>Guest Count:</strong>{" "}
                {selectedGuest.guestCount}
              </p>

              <p>
                <strong>Reminder Consent:</strong>{" "}
                {selectedGuest.reminderConsent
                  ? "Yes"
                  : "No"}
              </p>

              <div className="rounded-xl bg-violet-50 p-4">

                <p className="font-semibold text-violet-700">
                  Guest Message
                </p>

                <p className="mt-2 break-words text-gray-600">
                  {selectedGuest.message ||
                    "No message provided"}
                </p>

              </div>

            </div>

          </section>

        </div>

      )}

    </div>
  );
}