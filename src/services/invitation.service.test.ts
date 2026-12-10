import { afterEach, describe, expect, it, vi } from "vitest";
import { getInvitations } from "./invitation.service";

afterEach(() => vi.unstubAllGlobals());

describe("invitation pagination", () => {
  it("preserves cursor microseconds and deduplicates rows from changing pages", async () => {
    const updated_at = "2027-01-01T10:00:00.123456+00:00";
    const first = Array.from({ length: 100 }, (_, index) => ({ id: String(index + 1), updated_at }));
    const response = (data: typeof first) => Response.json({ success: true, data });
    const fetch = vi.fn()
      .mockResolvedValueOnce(response(first))
      .mockResolvedValueOnce(response([first[99], { id: "101", updated_at }]));
    vi.stubGlobal("fetch", fetch);

    const result = await getInvitations();

    expect(result.success && result.data).toHaveLength(101);
    const url = new URL(fetch.mock.calls[1][0], "http://localhost");
    expect(url.searchParams.get("after")).toBe("2027-01-01T10:00:00.123456Z");
    expect(url.searchParams.get("afterId")).toBe("100");
  });
});
