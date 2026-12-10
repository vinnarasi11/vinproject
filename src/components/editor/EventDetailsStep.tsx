"use client";

import type { EventDetails } from "@/types/invitation";
import AgendaEditor from "./AgendaEditor";

const inputClass =
  "mt-2 w-full rounded-xl border border-violet-200 bg-white px-4 py-3.5 text-sm outline-none focus:border-violet-600";

interface Props {
  details: EventDetails;
  onChange: (details: EventDetails) => void;
}

export default function EventDetailsStep({
  details,
  onChange,
}: Props) {
  function update(
    key: keyof EventDetails,
    value: string
  ) {
    onChange({
      ...details,
      [key]: value,
    });
  }
<AgendaEditor
  agenda={details.agenda ?? []}
  onChange={(agenda) =>
    onChange({
      ...details,
      agenda,
    })
  }
/>
  return (
    
    <section>
      <h2 className="text-2xl font-semibold text-violet-950">
        Tell us about your event
      </h2>

      <p className="mt-2 text-sm text-gray-500">
        Add the information your guests need to know.
      </p>

      <div className="mt-7 grid gap-5 md:grid-cols-2">
        <label className="text-sm font-medium">
          Event name *
          <input
            value={details.title}
            onChange={(e) =>
              update("title", e.target.value)
            }
            placeholder="e.g. Iniya's Birthday"
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium">
          Host name *
          <input
            value={details.hostName}
            onChange={(e) =>
              update("hostName", e.target.value)
            }
            placeholder="Host or family name"
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium">
          Event date *
          <input
            type="date"
            value={details.date}
            onChange={(e) =>
              update("date", e.target.value)
            }
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium">
          Event time *
          <input
            type="time"
            value={details.time}
            onChange={(e) =>
              update("time", e.target.value)
            }
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium md:col-span-2">
          Venue name *
          <input
            value={details.venue}
            onChange={(e) =>
              update("venue", e.target.value)
            }
            placeholder="Hotel, hall or residence"
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium md:col-span-2">
          Full address
          <textarea
            rows={3}
            value={details.address}
            onChange={(e) =>
              update("address", e.target.value)
            }
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium md:col-span-2">
          Google Maps link
          <input
            type="url"
            value={details.mapUrl}
            onChange={(e) =>
              update("mapUrl", e.target.value)
            }
            placeholder="https://maps.google.com/..."
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium md:col-span-2">
          Invitation message
          <textarea
            rows={5}
            maxLength={1000}
            value={details.description}
            onChange={(e) =>
              update("description", e.target.value)
            }
            placeholder="Write a special message for your guests..."
            className={inputClass}
          />
        </label>
      </div>
    </section>
  );
}