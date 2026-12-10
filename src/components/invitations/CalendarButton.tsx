"use client";

import { CalendarPlus } from "lucide-react";

import { toast } from "sonner";

import { downloadCalendar, googleCalendarUrl } from "@/lib/calendar";

import type {
  EventDetails,
} from "@/types/invitation";

interface Props {
  details: EventDetails;
  invitationId: string;
}

export default function CalendarButton({
  details,
  invitationId,
}: Props) {
  function handleDownload() {
    try {
      downloadCalendar(
        details,
        invitationId
      );

      toast.success("Calendar file generated");
    } catch {
      toast.error("Invalid event date or time");
    }
  }

  return (
    <div className="flex flex-wrap justify-center gap-3">
    <button
      type="button"
      onClick={handleDownload}
      className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-5 py-3 text-sm font-semibold text-violet-700 transition hover:bg-violet-50"
    >
      <CalendarPlus size={18} />

      Download calendar event
    </button>
    <a href={googleCalendarUrl(details)} target="_blank" rel="noreferrer"
      className="inline-flex items-center rounded-xl bg-violet-100 px-5 py-3 text-sm font-semibold text-violet-800">
      Add to Google Calendar
    </a>
    </div>
  );
}