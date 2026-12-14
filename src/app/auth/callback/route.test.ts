import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  getClaims: vi.fn(),
  reportCustomerAuthFailure: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: mocks })),
}));
vi.mock("@/lib/auth/customer-auth-errors", () => ({
  reportCustomerAuthFailure: mocks.reportCustomerAuthFailure,
}));

function callback(path = "/auth/callback?code=valid-code") {
  return new Request(`https://studio.example${path}`);
}

function location(response: Response) {
  const redirect = response.headers.get("location");
  if (!redirect) throw new Error("The callback did not return a redirect location.");
  return new URL(redirect);
}

describe("Supabase authentication callback", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.exchangeCodeForSession.mockResolvedValue({
      data: { user: { id: "customer-id" }, session: { access_token: "token" } },
      error: null,
    });
    mocks.getClaims.mockResolvedValue({ data: { claims: { amr: [{ method: "email" }] } }, error: null });
  });

  it("exchanges the code and redirects verified customers to a safe dashboard path", async () => {
    const response = await GET(callback("/auth/callback?code=valid-code&next=%2Fdashboard%2Ftemplates%3Fcategory%3Dbirthday"));
    expect(mocks.exchangeCodeForSession).toHaveBeenCalledWith("valid-code");
    expect(location(response).pathname + location(response).search).toBe("/dashboard/templates?category=birthday");
  });

  it("routes recovery sessions to the password reset page", async () => {
    mocks.getClaims.mockResolvedValue({ data: { claims: { amr: [{ method: "recovery" }] } }, error: null });
    const response = await GET(callback("/auth/callback?code=recovery-code&next=https%3A%2F%2Fevil.example"));
    expect(location(response).pathname).toBe("/reset-password");
  });

  it.each([
    "https%3A%2F%2Fevil.example",
    "%2F%2Fevil.example",
    "%2Fadmin",
  ])("falls back to the customer dashboard for an untrusted destination (%s)", async (next) => {
    const response = await GET(callback(`/auth/callback?code=valid-code&next=${next}`));
    expect(location(response).pathname).toBe("/dashboard");
  });

  it("identifies expired links and safely rejects invalid or missing codes", async () => {
    mocks.exchangeCodeForSession.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { code: "otp_expired", status: 403 },
    });
    const expired = await GET(callback());
    expect(location(expired).pathname + location(expired).search).toBe("/login?error=link_expired");

    mocks.exchangeCodeForSession.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { code: "invalid_grant", status: 400 },
    });
    const invalid = await GET(callback());
    expect(location(invalid).searchParams.get("error")).toBe("authentication_failed");

    const missing = await GET(callback("/auth/callback"));
    expect(location(missing).searchParams.get("error")).toBe("authentication_failed");
    expect(mocks.exchangeCodeForSession).toHaveBeenCalledTimes(2);
  });
});
