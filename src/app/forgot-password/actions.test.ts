import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requestCustomerRecovery, resetCustomerPassword, verifyCustomerRecovery } from "./actions";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  getCookie: vi.fn(),
  setCookie: vi.fn(),
  signInWithOtp: vi.fn(),
  verifyOtp: vi.fn(),
  signOut: vi.fn(),
  updateUserById: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: mocks.getCookie, set: mocks.setCookie }) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ rpc: mocks.rpc, auth: { admin: { updateUserById: mocks.updateUserById } } }),
}));
vi.mock("@/lib/supabase/server", () => ({ createIsolatedAuthClient: () => ({ auth: mocks }) }));
vi.mock("@/lib/auth/customer-auth-errors", () => import("../../lib/auth/customer-auth-errors"));
vi.mock("@/schemas/auth", () => import("../../schemas/auth"));
vi.mock("@/schemas/phone", () => import("../../schemas/phone"));

const phone = "+12025550100";
const form = (values: Record<string, string>) => {
  const result = new FormData();
  for (const [key, value] of Object.entries(values)) result.set(key, value);
  return result;
};

describe("customer password recovery", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "unit-test-key");
  });

  afterEach(() => vi.unstubAllEnvs());

  it("asks Supabase to send an OTP without creating an account and returns the same response for an ineligible number", async () => {
    const request = form({ countryCode: "+1", mobile: "2025550100" });
    mocks.rpc.mockResolvedValueOnce({ data: false, error: null });
    await expect(requestCustomerRecovery(request)).resolves.toEqual({ phone });
    expect(mocks.signInWithOtp).not.toHaveBeenCalled();
    mocks.rpc.mockResolvedValueOnce({ data: true, error: null });
    mocks.signInWithOtp.mockResolvedValue({ error: null });
    await expect(requestCustomerRecovery(request)).resolves.toEqual({ phone });
    expect(mocks.signInWithOtp).toHaveBeenCalledWith({ phone, options: { channel: "sms", shouldCreateUser: false } });
  });

  it("rejects invalid and expired codes without issuing a password-reset grant", async () => {
    await expect(verifyCustomerRecovery(form({ phone, code: "012" }))).resolves.toMatchObject({ message: expect.any(String) });
    expect(mocks.verifyOtp).not.toHaveBeenCalled();
    mocks.rpc.mockResolvedValueOnce({ data: true });
    mocks.verifyOtp.mockResolvedValueOnce({ error: { code: "otp_expired" } });
    await expect(verifyCustomerRecovery(form({ phone, code: "012345" }))).resolves.toMatchObject({ message: expect.stringContaining("expired") });
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });

  it("validates phone ownership, revokes the temporary session and issues only a hashed single-use grant", async () => {
    mocks.rpc.mockResolvedValue({ data: true });
    mocks.verifyOtp.mockResolvedValue({ data: {
      user: { id: "verified-id", phone: "12025550100", phone_confirmed_at: "2024-01-01" },
      session: { access_token: "mock-token" },
    } });
    mocks.signOut.mockResolvedValue({ error: null });
    await expect(verifyCustomerRecovery(form({ phone, code: "012345" }))).resolves.toEqual({ verified: true });
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(mocks.rpc).toHaveBeenLastCalledWith("issue_customer_recovery_grant", {
      p_user_id: "verified-id", p_token_hash: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
    expect(mocks.setCookie).toHaveBeenCalledWith(
      "kv-customer-password-recovery", expect.stringMatching(/^[\w-]{43}$/),
      expect.objectContaining({ httpOnly: true, sameSite: "strict", maxAge: 300 }),
    );
    expect(mocks.updateUserById).not.toHaveBeenCalled();
  });

  it("requires a live grant and uses the verified account ID rather than any submitted identity", async () => {
    const request = form({ password: "NewPassword9", confirmPassword: "NewPassword9", userId: "untrusted-id" });
    await expect(resetCustomerPassword(request)).resolves.toMatchObject({ restart: true });
    mocks.getCookie.mockReturnValue({ value: "a".repeat(43) });
    mocks.rpc.mockResolvedValueOnce({ data: null }).mockResolvedValueOnce({ data: "verified-id" });
    await expect(resetCustomerPassword(request)).resolves.toMatchObject({ restart: true });
    expect(mocks.updateUserById).not.toHaveBeenCalled();
    mocks.updateUserById.mockResolvedValue({ error: null });
    await expect(resetCustomerPassword(request)).resolves.toEqual({ reset: true });
    expect(mocks.updateUserById).toHaveBeenCalledWith("verified-id", { password: "NewPassword9" });
  });
});
