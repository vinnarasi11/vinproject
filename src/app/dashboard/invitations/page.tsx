
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import {
  Plus,
  Search,
  CalendarDays,
  MapPin,
  Copy,
  Archive,
  RotateCcw,
  Trash2,
  RefreshCw,
  Loader2,
  AlertCircle,
  Mail,
  Pencil,
  FileText,
  LayoutGrid,
  CheckCircle2,
} from "lucide-react";

import { toast } from "sonner";

import InvitationSharing from "@/components/invitations/InvitationSharing";
import { useInvitations } from "@/hooks/useInvitations";

import type {
  InvitationView,
} from "@/types/invitation-view";

// ==========================================
// TYPES
// ==========================================

type StatusFilter =
  | "all"
  | "draft"
  | "published"
  | "archived";

type CategoryFilter =
  | "all"
  | "wedding"
  | "birthday"
  | "engagement"
  | "celebration";

type Action =
  | "duplicate"
  | "archive"
  | "restore"
  | "delete"
  | "publish"
  | "unpublish";

// ==========================================
// CATEGORY STYLES
// ==========================================

const categoryStyles = {
  wedding:
    "from-amber-50 via-orange-50 to-amber-100 text-amber-900",

  birthday:
    "from-violet-100 via-purple-50 to-fuchsia-100 text-violet-900",

  engagement:
    "from-rose-50 via-pink-50 to-rose-100 text-rose-900",

  celebration:
    "from-yellow-50 via-amber-50 to-orange-100 text-amber-900",
};

const categoryLabels = {
  wedding: "Wedding",
  birthday: "Birthday",
  engagement: "Engagement",
  celebration: "Celebration",
};

const statusStyles = {
  draft:
    "bg-amber-100 text-amber-700",

  published:
    "bg-green-100 text-green-700",

  archived:
    "bg-gray-200 text-gray-600",
};

// ==========================================
// DATE FORMATTER
// ==========================================

function formatDate(date: string) {
  if (!date) return "Date not selected";

  const parsed = new Date(
    `${date.slice(0, 10)}T00:00:00`
  );

  if (Number.isNaN(parsed.getTime())) {
    return "Invalid date";
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatUpdatedAt(date: string) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Not available";
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function InvitationsPage() {
  const {
    invitations,
    loading,
    error,
    processingId,
    publish,
    unpublish,
    processingAction,
    refresh,
    duplicate,
    archive,
    restore,
    remove,
  } = useInvitations();

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [categoryFilter, setCategoryFilter] =
    useState<CategoryFilter>("all");

  // ==========================================
  // STATISTICS
  // ==========================================

  const statistics = useMemo(() => {
    return {
      total: invitations.length,

      draft: invitations.filter(
        (item) => item.status === "draft"
      ).length,

      published: invitations.filter(
        (item) => item.status === "published"
      ).length,

      archived: invitations.filter(
        (item) => item.status === "archived"
      ).length,
    };
  }, [invitations]);

  const statisticCards = [
    {
      label: "Total Invitations",
      value: statistics.total,
      icon: Mail,
      iconStyle: "bg-violet-100 text-violet-600",
      filter: "all" as StatusFilter,
    },
    {
      label: "Draft Invitations",
      value: statistics.draft,
      icon: FileText,
      iconStyle: "bg-amber-100 text-amber-600",
      filter: "draft" as StatusFilter,
    },
    {
      label: "Published",
      value: statistics.published,
      icon: CheckCircle2,
      iconStyle: "bg-green-100 text-green-600",
      filter: "published" as StatusFilter,
    },
    {
      label: "Archived",
      value: statistics.archived,
      icon: Archive,
      iconStyle: "bg-gray-100 text-gray-600",
      filter: "archived" as StatusFilter,
    },
  ];

  // ==========================================
  // SEARCH AND FILTERS
  // ==========================================

  const [listPage, setListPage] = useState(0);
  const pageSize = 24;
  const filteredInvitations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return invitations.filter((invitation) => {
      const matchesSearch =
        !query ||
        [
          invitation.title,
          invitation.hostName,
          invitation.venue,
          invitation.category,
        ].some((value) =>
          value.toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === "all" ||
        invitation.status === statusFilter;

      const matchesCategory =
        categoryFilter === "all" ||
        invitation.category === categoryFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesCategory
      );
    });
  }, [
    invitations,
    search,
    statusFilter,
    categoryFilter,
  ]);
  const pageCount = Math.max(1, Math.ceil(filteredInvitations.length / pageSize));
  const shownPage = Math.min(listPage, pageCount - 1);
  const visibleInvitations = filteredInvitations.slice(shownPage * pageSize, (shownPage + 1) * pageSize);


  // ==========================================
  // INVITATION ACTIONS
  // ==========================================

  async function handleAction(
    invitation: InvitationView,
    action: Action
  ) {
    if (processingId) return;

    if (action === "delete") {
      const confirmed = window.confirm(
        `Are you sure you want to permanently delete "${invitation.title}"? This action cannot be undone.`
      );

      if (!confirmed) return;
    }

    if (action === "archive") {
      const confirmed = window.confirm(
        `Archive "${invitation.title}"? You can restore it later.`
      );

      if (!confirmed) return;
    }

    try {
      const result =
        action === "duplicate"
          ? await duplicate(invitation.id)
          : action === "archive"
          ? await archive(invitation.id)
          : action === "restore"
          ? await restore(invitation.id)
          : action === "publish"
          ? await publish(invitation.id)
          : action === "unpublish"
          ? await unpublish(invitation.id)
          : await remove(invitation.id);

      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (err) {
      console.error(
        "Invitation operation failed:",
        err
      );

      toast.error(
        "Unable to complete the operation."
      );
    }
  }

  function isProcessing(
    invitationId: string,
    action: Action
  ) {
    return (
      processingId === invitationId &&
      processingAction === action
    );
  }

  function clearFilters() {
    setListPage(0);
    setSearch("");
    setStatusFilter("all");
    setCategoryFilter("all");
  }

  async function handleRefresh() {
    const success = await refresh();

    if (success) {
      toast.success("Invitations refreshed.");
    } else {
      toast.error("Unable to refresh invitations.");
    }
  }

  // ==========================================
  // PAGE CONTENT
  // ==========================================

  return (
    <div className="mx-auto max-w-[1600px] space-y-8">

      {/* PAGE HEADER */}

      <div data-page="invitations" className="studio-page-heading flex flex-wrap items-center justify-between gap-4">

        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-violet-600">
            <LayoutGrid className="h-4 w-4" />
            Invitation Workspace
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            My Invitations
          </h1>

          <p className="mt-2 text-sm text-gray-500 md:text-base">
            Create, customize and manage your special
            celebrations in one place.
          </p>
        </div>

        <Link
          href="/dashboard/create"
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
        >
          <Plus className="h-5 w-5" />
          Create Invitation
        </Link>

      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

        {statisticCards.map((card) => {
          const Icon = card.icon;

          return (
            <button
              key={card.label}
              type="button"
              onClick={() => {
                setListPage(0);
                setStatusFilter(card.filter);
              }}
              className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:border-violet-300 hover:shadow-md ${
                statusFilter === card.filter
                  ? "border-violet-400 ring-1 ring-violet-200"
                  : "border-gray-100"
              }`}
            >
              <div className="flex items-center justify-between gap-3">

                <div>
                  <p className="text-xs font-medium text-gray-500 md:text-sm">
                    {card.label}
                  </p>

                  <p className="mt-3 text-3xl font-bold text-gray-900">
                    {loading ? "—" : card.value}
                  </p>
                </div>

                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconStyle}`}
                >
                  <Icon className="h-5 w-5" />
                </div>

              </div>
            </button>
          );
        })}

      </div>

      {/* DATABASE INFORMATION */}

      <div className="flex items-start gap-3 rounded-2xl border border-violet-100 bg-violet-50 p-4">

        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />

        <div>
          <p className="text-sm font-semibold text-violet-900">
            Cloud invitation workspace
          </p>

          <p className="mt-1 text-sm leading-relaxed text-violet-700">
            Your database drafts can be accessed and edited
            from different devices using the same account.
            Publish a completed draft to share it with guests.
          </p>
        </div>

      </div>

      {/* SEARCH AND FILTERS */}

      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">

        <div className="flex flex-wrap items-center gap-3">

          {/* SEARCH */}

          <div className="relative min-w-[200px] flex-1">

            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

            <input
              type="search"
              aria-label="Search invitations"
              placeholder="Search invitations..."
              value={search}
              onChange={(event) => {
                setListPage(0);
                setSearch(event.target.value);
              }}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm text-gray-700 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
            />

          </div>

          {/* STATUS FILTER */}

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => {
              setListPage(0);
              setStatusFilter(event.target.value as StatusFilter);
            }}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none focus:border-violet-400"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>

          {/* CATEGORY FILTER */}

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(event) => {
              setListPage(0);
              setCategoryFilter(event.target.value as CategoryFilter);
            }}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none focus:border-violet-400"
          >
            <option value="all">All Categories</option>
            <option value="wedding">Wedding</option>
            <option value="birthday">Birthday</option>
            <option value="engagement">Engagement</option>
            <option value="celebration">Celebration</option>
          </select>

          {/* REFRESH */}

          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={loading || !!processingId}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm font-medium text-gray-600 transition hover:bg-violet-50 hover:text-violet-600 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                loading ? "animate-spin" : ""
              }`}
            />

            Refresh
          </button>

        </div>

        <div className="mt-4 flex items-center justify-between gap-3">

          <p className="text-xs text-gray-500">
            {loading
              ? "Loading invitations..."
              : `${filteredInvitations.length} of ${invitations.length} invitations`}
          </p>

          {(search ||
            statusFilter !== "all" ||
            categoryFilter !== "all") && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-violet-600 hover:underline"
            >
              Clear filters
            </button>
          )}

        </div>

      </div>

      {/* ERROR STATE */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5"
        >
          <div className="flex items-start gap-3">

            <AlertCircle className="h-5 w-5 shrink-0 text-red-500" />

            <div>
              <h3 className="font-semibold text-red-800">
                Unable to load invitations
              </h3>

              <p className="mt-1 text-sm text-red-600">
                {error}
              </p>
            </div>

          </div>

          <button
            type="button"
            disabled={loading || !!processingId}
            onClick={() => void handleRefresh()}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            Try Again
          </button>

        </div>
      )}

      {/* LOADING STATE */}

      {loading && (
        <div className="flex min-h-[350px] flex-col items-center justify-center rounded-3xl border border-gray-100 bg-white">

          <Loader2 className="h-10 w-10 animate-spin text-violet-600" />

          <h3 className="mt-5 font-semibold text-gray-800">
            Loading your invitations
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Retrieving your database records...
          </p>

        </div>
      )}

      {/* EMPTY STATE */}

      {!loading &&
        !error &&
        filteredInvitations.length === 0 && (
          <div className="rounded-3xl border border-dashed border-violet-200 bg-white px-6 py-20 text-center">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-violet-100">
              <Mail className="h-9 w-9 text-violet-500" />
            </div>

            <h2 className="mt-6 text-xl font-bold text-gray-900">
              {invitations.length === 0
                ? "Create your first invitation"
                : "No matching invitations"}
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-gray-500">
              {invitations.length === 0
                ? "Choose a beautiful template and create a personalized invitation for your special celebration."
                : "Try changing your search or filters to find the invitation you are looking for."}
            </p>

            {invitations.length === 0 ? (
              <Link
                href="/dashboard/create"
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700"
              >
                <Plus className="h-4 w-4" />
                Create Invitation
              </Link>
            ) : (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-7 rounded-xl border border-violet-200 px-6 py-3 text-sm font-semibold text-violet-600 hover:bg-violet-50"
              >
                Clear Filters
              </button>
            )}

          </div>
        )}

      {/* INVITATION GRID */}

      {!loading &&
        !error &&
        filteredInvitations.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">

            {visibleInvitations.map((invitation) => (
              <article
                key={invitation.id}
                className="group overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition hover:border-violet-200 hover:shadow-lg"
              >

                {/* INVITATION COVER */}

                <div
                  className={`relative flex min-h-[210px] flex-col items-center justify-center overflow-hidden bg-gradient-to-br p-7 text-center ${
                    categoryStyles[invitation.category]
                  }`}
                >

                  {/* DECORATIONS */}

                  <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full border border-white/60" />

                  <div className="pointer-events-none absolute -bottom-16 -left-12 h-48 w-48 rounded-full border border-white/60" />

                  {/* STATUS BADGE */}

                  <span
                    className={`absolute right-4 top-4 rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      statusStyles[invitation.status]
                    }`}
                  >
                    {invitation.status}
                  </span>

                  <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-70">
                    {categoryLabels[invitation.category]}
                  </p>

                  <h2 className="mt-4 break-words font-serif text-2xl font-bold leading-tight md:text-3xl">
                    {invitation.title ||
                      "Untitled Invitation"}
                  </h2>

                  <p className="mt-3 text-sm opacity-70">
                    Hosted by{" "}
                    {invitation.hostName || "Host"}
                  </p>

                </div>

                {/* INVITATION DETAILS */}

                <div className="space-y-4 p-5">

                  <div className="flex items-center gap-3">

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50">
                      <CalendarDays className="h-4 w-4 text-violet-600" />
                    </div>

                    <div>
                      <p className="text-xs text-gray-400">
                        Event Date
                      </p>

                      <p className="mt-0.5 text-sm font-medium text-gray-700">
                        {formatDate(invitation.date)}
                      </p>
                    </div>

                  </div>

                  <div className="flex items-center gap-3">

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50">
                      <MapPin className="h-4 w-4 text-violet-600" />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs text-gray-400">
                        Venue
                      </p>

                      <p className="mt-0.5 truncate text-sm font-medium text-gray-700">
                        {invitation.venue ||
                          "Venue not selected"}
                      </p>
                    </div>

                  </div>

                  <div className="border-t border-gray-100 pt-4">

                    <p className="text-xs text-gray-400">
                      Last updated:{" "}
                      {formatUpdatedAt(
                        invitation.updatedAt
                      )}
                    </p>

                  </div>

                  {/* INVITATION ACTIONS */}

                  <div className="flex flex-wrap items-center gap-2">

                    {/* DRAFT ACTIONS */}

                    {invitation.status === "draft" && (
                      <>

                        {/* EDIT INVITATION */}

                        {processingId ? (
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3.5 py-2.5 text-xs font-semibold text-white opacity-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit Invitation
                          </button>
                        ) : (
                          <Link
                            href={`/dashboard/create?id=${encodeURIComponent(
                              invitation.id
                            )}`}
                            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit Invitation
                          </Link>
                        )}

                        {/* DUPLICATE */}

                        <button
                          type="button"
                          disabled={!!processingId}
                          onClick={() =>
                            void handleAction(
                              invitation,
                              "duplicate"
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-2.5 text-xs font-medium text-violet-700 transition hover:bg-violet-100 disabled:opacity-50"
                        >
                          {isProcessing(
                            invitation.id,
                            "duplicate"
                          ) ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}

                          Duplicate
                        </button>

                        {/* ARCHIVE */}

                        <button
                          type="button"
                          disabled={!!processingId}
                          onClick={() =>
                            void handleAction(
                              invitation,
                              "archive"
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
                        >
                          {isProcessing(
                            invitation.id,
                            "archive"
                          ) ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Archive className="h-3.5 w-3.5" />
                          )}

                          Archive
                        </button>

                        {/* DELETE */}

                        <button
                          type="button"
                          disabled={!!processingId}
                          onClick={() =>
                            void handleAction(
                              invitation,
                              "delete"
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-xs font-medium text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                        >
                          {isProcessing(
                            invitation.id,
                            "delete"
                          ) ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}

                          Delete
                        </button>

                      </>
                    )}

                    {invitation.status === "draft" && (
                      <button type="button" disabled={!!processingId} className="rounded-lg bg-violet-600 px-4 py-2 text-sm text-white" onClick={() => void handleAction(invitation, "publish")}>Publish</button>
                    )}
                    {invitation.status === "archived" && (
                      <button type="button" disabled={!!processingId} className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700" onClick={() => void handleAction(invitation, "delete")}>Delete</button>
                    )}

                    {/* ARCHIVED ACTIONS */}

                    {invitation.status === "archived" && (
                      <button
                        type="button"
                        disabled={!!processingId}
                        onClick={() =>
                          void handleAction(
                            invitation,
                            "restore"
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-green-50 px-4 py-2.5 text-xs font-semibold text-green-700 transition hover:bg-green-100 disabled:opacity-50"
                      >
                        {isProcessing(
                          invitation.id,
                          "restore"
                        ) ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5" />
                        )}

                        Restore Invitation
                      </button>
                    )}

                    {/* PUBLISHED ACTIONS */}

                    {invitation.status === "published" && (
                      <>
                        <Link className="rounded-lg bg-violet-50 px-4 py-2 text-sm text-violet-700"
                          href={`/dashboard/create?id=${encodeURIComponent(invitation.id)}`}>Edit draft</Link>
                        <button type="button" disabled={!!processingId} className="rounded-lg bg-violet-600 px-4 py-2 text-sm text-white"
                          onClick={() => void handleAction(invitation, "publish")}>Republish</button>
                        <InvitationSharing id={invitation.id} title={invitation.title} />
                        <button type="button" disabled={!!processingId} className="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-700" onClick={() => void handleAction(invitation, "unpublish")}>Unpublish</button>
                        <button type="button" disabled={!!processingId} className="rounded-lg bg-gray-100 px-4 py-2 text-sm" onClick={() => void handleAction(invitation, "archive")}>Archive</button>
                      </>
                    )}

                  </div>

                </div>

              </article>
            ))}

          </div>
        )}

      {pageCount > 1 && (
        <nav aria-label="Invitation pages" className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button type="button" className="rounded-lg bg-violet-50 px-4 py-2 text-sm text-violet-800 disabled:opacity-50"
            disabled={shownPage === 0} onClick={() => setListPage(shownPage - 1)}>Previous</button>
          <span className="text-sm text-gray-600">Page {shownPage + 1} of {pageCount}</span>
          <button type="button" className="rounded-lg bg-violet-50 px-4 py-2 text-sm text-violet-800 disabled:opacity-50"
            disabled={shownPage === pageCount - 1} onClick={() => setListPage(shownPage + 1)}>Next</button>
        </nav>
      )}
    </div>
  );
}
