import type {
  EventDetails,
} from "@/types/invitation";

function escapeICS(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatICSDate(date: Date) {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

function eventRange(details: EventDetails) {
  const start = new Date(`${details.date}T${details.time}:00+05:30`);
  if (Number.isNaN(start.getTime())) throw new Error("Invalid event date or time");
  return { start, end: new Date(start.getTime() + 2 * 60 * 60 * 1000) };
}

export function googleCalendarUrl(details: EventDetails) {
  const { start, end } = eventRange(details);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: details.title,
    dates: `${formatICSDate(start)}/${formatICSDate(end)}`,
    details: details.description,
    location: [details.venue, details.address].filter(Boolean).join(", "),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export function downloadCalendar(details: EventDetails, invitationId: string) {
  const { start, end } = eventRange(details);

  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Invite Studio//Events//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",

    `UID:${invitationId}@invite-studio`,

    `DTSTAMP:${formatICSDate(new Date())}`,

    `DTSTART:${formatICSDate(start)}`,

    `DTEND:${formatICSDate(end)}`,

    `SUMMARY:${escapeICS(details.title)}`,

    `DESCRIPTION:${escapeICS(
      details.description
    )}`,

    `LOCATION:${escapeICS(
      `${details.venue}, ${details.address}`
    )}`,

    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n") + "\r\n";

  const blob = new Blob([content], {
    type: "text/calendar;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);

  const anchor =
    document.createElement("a");

  anchor.href = url;

  anchor.download = "invitation-event.ics";

  document.body.appendChild(anchor);

  anchor.click();

  anchor.remove();

  setTimeout(
    () => URL.revokeObjectURL(url),
    1000
  );
}