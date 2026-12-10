import { describe, expect, it } from "vitest";
import { defaultEventDetails } from "../types/invitation";
import { googleCalendarUrl } from "./calendar";

describe("Google Calendar links", () => {
  it("encodes the invitation details and the event's India time in UTC", () => {
    const url = new URL(googleCalendarUrl({
      ...defaultEventDetails,
      title: "A & B",
      date: "2027-01-15",
      time: "00:30",
      venue: "Garden",
      address: "Chennai",
      description: "Bring a friend\nSee you there",
    }));

    expect(url.hostname).toBe("calendar.google.com");
    expect(url.searchParams.get("dates")).toBe("20270114T190000Z/20270114T210000Z");
    expect(url.searchParams.get("text")).toBe("A & B");
    expect(url.searchParams.get("location")).toBe("Garden, Chennai");
    expect(url.searchParams.get("details")).toBe("Bring a friend\nSee you there");
  });
});
