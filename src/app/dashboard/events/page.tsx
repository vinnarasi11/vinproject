"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useInvitations } from "@/hooks/useInvitations";

export default function EventsPage() {
  const { invitations, loading, error, refresh } = useInvitations();

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header data-page="events" className="studio-page-heading flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-violet-950">Events</h1>
          <p className="mt-2 text-sm text-gray-600">View the event details saved with your invitations.</p>
        </div>
        <Link href="/dashboard/create?step=details"
          className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-800">
          <Plus size={18} /> Create event
        </Link>
      </header>

      {loading && <p role="status" className="text-sm text-violet-700">Loading events…</p>}
      {error && (
        <div role="alert" className="space-y-2 rounded-xl bg-white p-4 text-sm text-red-700">
          <p>{error}</p>
          <button type="button" onClick={() => void refresh()} className="font-semibold underline">Try again</button>
        </div>
      )}
      {!loading && !error && invitations.length === 0 && (
        <p className="rounded-xl border border-violet-100 bg-white p-6 text-sm text-gray-600">Events appear here after you save an invitation.</p>
      )}
      {!loading && !error && invitations.length > 0 && (
        <ul className="space-y-4">
          {invitations.map((event) => (
            <li key={event.id}>
              <details className="rounded-xl border border-violet-100 bg-white p-5">
                <summary className="cursor-pointer break-words font-semibold text-violet-950">
                  {event.title} <span className="ml-2 text-xs font-medium capitalize text-violet-700">{event.status}</span>
                </summary>
                <dl className="mt-4 grid gap-4 break-words text-sm text-gray-700 sm:grid-cols-2">
                  <div><dt className="font-semibold">Host</dt><dd>{event.hostName}</dd></div>
                  <div><dt className="font-semibold">Date and time</dt><dd>{[event.date, event.time.slice(0, 5)].filter(Boolean).join(" · ") || "To be set"}</dd></div>
                  <div><dt className="font-semibold">Venue</dt><dd>{[event.venue, event.address].filter(Boolean).join(", ") || "To be set"}</dd></div>
                  {event.description && <div><dt className="font-semibold">Description</dt><dd>{event.description}</dd></div>}
                </dl>
                {event.status !== "archived" && (
                  <Link href={`/dashboard/create?id=${encodeURIComponent(event.id)}`}
                    className="mt-4 inline-block text-sm font-semibold text-violet-700 hover:underline">Edit event details</Link>
                )}
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
