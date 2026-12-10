"use client";

import {
  Plus,
  Trash2,
  CalendarDays,
} from "lucide-react";

import type { AgendaItem } from "@/types/invitation";

interface Props {
  agenda: AgendaItem[];
  onChange: (agenda: AgendaItem[]) => void;
}

const inputClass =
  "mt-2 w-full rounded-xl border border-violet-200 px-4 py-3 text-sm outline-none focus:border-violet-600";

export default function AgendaEditor({
  agenda,
  onChange,
}: Props) {
  function addSession() {
    onChange([
      ...agenda,
      {
        id: crypto.randomUUID(),
        title: "",
        date: "",
        time: "",
        venue: "",
        description: "",
      },
    ]);
  }

  function updateSession(
    id: string,
    key: keyof Omit<AgendaItem, "id">,
    value: string
  ) {
    onChange(
      agenda.map((item) =>
        item.id === id
          ? { ...item, [key]: value }
          : item
      )
    );
  }

  function removeSession(id: string) {
    onChange(
      agenda.filter((item) => item.id !== id)
    );
  }

  return (
    <section className="mt-10 border-t border-violet-100 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold text-violet-950">
            Event Agenda
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Add ceremonies, activities and event schedules.
          </p>
        </div>

        <button
          type="button"
          onClick={addSession}
          disabled={agenda.length >= 20}
          className="flex items-center gap-2 rounded-xl bg-violet-100 px-4 py-3 text-sm font-semibold text-violet-800 disabled:opacity-50"
        >
          <Plus size={18} />
          Add Session
        </button>
      </div>

      {agenda.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-violet-200 py-10 text-center">
          <CalendarDays
            size={32}
            className="mx-auto text-violet-400"
          />

          <p className="mt-3 text-sm text-gray-500">
            No agenda sessions added.
          </p>
        </div>
      )}

      <div className="mt-6 space-y-5">
        {agenda.map((item, index) => (
          <article
            key={item.id}
            className="rounded-2xl border border-violet-100 bg-violet-50/30 p-5"
          >
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm font-semibold text-violet-800">
                Session {index + 1}
              </p>

              <button
                type="button"
                aria-label="Remove session"
                onClick={() => removeSession(item.id)}
                className="text-red-500"
              >
                <Trash2 size={18} />
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium md:col-span-2">
                Session name

                <input
                  value={item.title}
                  maxLength={100}
                  onChange={(e) =>
                    updateSession(
                      item.id,
                      "title",
                      e.target.value
                    )
                  }
                  placeholder="e.g. Cake Cutting"
                  className={inputClass}
                />
              </label>

              <label className="text-sm font-medium">
                Date

                <input
                  type="date"
                  value={item.date}
                  onChange={(e) =>
                    updateSession(
                      item.id,
                      "date",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </label>

              <label className="text-sm font-medium">
                Time

                <input
                  type="time"
                  value={item.time}
                  onChange={(e) =>
                    updateSession(
                      item.id,
                      "time",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </label>

              <label className="text-sm font-medium md:col-span-2">
                Venue

                <input
                  value={item.venue}
                  onChange={(e) =>
                    updateSession(
                      item.id,
                      "venue",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </label>

              <label className="text-sm font-medium md:col-span-2">
                Description

                <textarea
                  rows={3}
                  maxLength={500}
                  value={item.description}
                  onChange={(e) =>
                    updateSession(
                      item.id,
                      "description",
                      e.target.value
                    )
                  }
                  className={inputClass}
                />
              </label>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}