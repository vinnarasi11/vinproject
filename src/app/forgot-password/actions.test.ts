import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requestCustomerRecovery, resetCustomerPassword } from "./actions";

const mocks = vi.hoisted(() => ({
  resetPasswordForEmail: vi.fn(),
  getClaims: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: mocks })),
}));
vi.mock("@/lib/auth/email-callback", () => ({
  emailAuthCallbackUrl: vi.fn(async () => "https://studio.example/auth/callback"),
}));
vi.mock("@/lib/auth/customer-auth-errors", () => import("../../lib/auth/customer-auth-errors"));
vi.mock("@/schemas/auth", () => import("../../schemas/auth"));

function form(values: Record<string, string>) {
  const result = new FormData();
  for (const [key, value] of Object.entries(values)) result.set(key, value);
  return result;
}

const validPassword = { password: "NewPassword9", confirmPassword: "NewPassword9" };

describe("customer email password recovery", () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(() => vi.unstubAllEnvs());

  it("requests a recovery link through the configured auth callback", async () => {
    mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
    await expect(requestCustomerRecovery(form({ email: " Customer@Example.invalid " })))
      .resolves.toEqual({ sent: true });
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith("customer@example.invalid", {
      redirectTo: "https://studio.example/auth/callback",
    });
  });

  it("returns the same response for unknown accounts and rejects invalid email", async () => {
    mocks.resetPasswordForEmail.mockResolvedValue({ error: { code: "user_not_found", status: 404 } });
    await expect(requestCustomerRecovery(form({ email: "customer@example.invalid" })))
      .resolves.toEqual({ sent: true });
    await expect(requestCustomerRecovery(form({ email: "" })))
      .resolves.toMatchObject({ message: "Enter a valid email address." });
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledTimes(1);
  });

  it("requires a verified recovery session before changing a password", async () => {
    mocks.getClaims.mockResolvedValue({ data: { claims: { amr: [{ method: "password" }] } }, error: null });
    await expect(resetCustomerPassword(form(validPassword)))
      .resolves.toMatchObject({ message: expect.stringContaining("valid password reset link") });
    expect(mocks.updateUser).not.toHaveBeenCalled();

    await expect(resetCustomerPassword(form({ ...validPassword, confirmPassword: "MismatchPassword9" })))
      .resolves.toMatchObject({ message: "Passwords do not match." });
    expect(mocks.getClaims).toHaveBeenCalledTimes(1);
  });

  it("updates the password only for a recovery claim and clears the local session", async () => {
    mocks.getClaims.mockResolvedValue({ data: { claims: { amr: [{ method: "recovery" }] } }, error: null });
    mocks.updateUser.mockResolvedValue({ error: null });
    mocks.signOut.mockResolvedValue({ error: null });
    await expect(resetCustomerPassword(form(validPassword))).resolves.toEqual({ reset: true });
    expect(mocks.updateUser).toHaveBeenCalledWith({ password: "NewPassword9" });
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
});
