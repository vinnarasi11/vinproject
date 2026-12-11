import { beforeEach, describe, expect, it, vi } from "vitest";
import { loginCustomer, registerCustomer, resendCustomerCode, verifyCustomerPhone } from "./actions";

const mocks = vi.hoisted(() => ({
  signUp: vi.fn(),
  verifyOtp: vi.fn(),
  resend: vi.fn(),
  signOut: vi.fn(),
  signInWithPassword: vi.fn(),
  setSession: vi.fn(),
  canUseSignupSession: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: mocks }),
  createIsolatedAuthClient: () => ({ auth: mocks }),
}));
vi.mock("@/lib/auth/customer-registration", () => ({ canUseSignupSession: mocks.canUseSignupSession }));
vi.mock("@/lib/auth/customer-auth-errors", () => import("../../lib/auth/customer-auth-errors"));
vi.mock("@/schemas/auth", () => import("../../schemas/auth"));
vi.mock("@/schemas/phone", () => import("../../schemas/phone"));

const user = { id: "customer-id" };
const session = { access_token: "mock-token", refresh_token: "mock-refresh-token" };

function registrationForm() {
  const form = new FormData();
  for (const [name, value] of Object.entries({
    name: "Test Customer",
    email: "customer@example.invalid",
    countryCode: "+1",
    mobile: "+1 (202) 555-0100",
    password: "TestPassword9",
    confirmPassword: "TestPassword9",
  })) form.set(name, value);
  return form;
}

function otpForm(code = "001234") {
  const form = new FormData();
  form.set("phone", "+12025550100");
  form.set("code", code);
  return form;
}

describe("customer authentication", () => {
  beforeEach(() => vi.resetAllMocks());

  it("submits the password and contact details to Supabase and waits for SMS confirmation", async () => {
    mocks.signUp.mockResolvedValue({ data: { user, session: null }, error: null });
    await expect(registerCustomer(registrationForm())).resolves.toEqual({ phone: "+12025550100", codeRequested: true });
    expect(mocks.signUp).toHaveBeenCalledWith({
      phone: "+12025550100",
      password: "TestPassword9",
      options: { channel: "sms", data: { full_name: "Test Customer", contact_email: "customer@example.invalid" } },
    });
    expect(mocks.setSession).not.toHaveBeenCalled();
  });

  it("does not expose a duplicate account on signup", async () => {
    mocks.signUp.mockResolvedValue({ data: {}, error: { status: 422, code: "user_already_exists" } });
    await expect(registerCustomer(registrationForm())).resolves.toEqual({ phone: "+12025550100", codeRequested: true });
    expect(mocks.setSession).not.toHaveBeenCalled();
  });

  it("registers and signs in different customers using their own mobile credentials", async () => {
    const first = registrationForm();
    const second = registrationForm();
    second.set("name", "Another Customer");
    second.set("countryCode", "+91");
    second.set("mobile", "+44 7400 123456");
    second.set("password", "AnotherPassword9");
    second.set("confirmPassword", "AnotherPassword9");

    mocks.signUp
      .mockResolvedValueOnce({ data: { user, session: null }, error: null })
      .mockResolvedValueOnce({ data: { user: { id: "other-customer-id" }, session: null }, error: null });
    await expect(registerCustomer(first)).resolves.toMatchObject({ phone: "+12025550100" });
    await expect(registerCustomer(second)).resolves.toMatchObject({ phone: "+447400123456" });
    expect(mocks.signUp).toHaveBeenNthCalledWith(1, expect.objectContaining({ phone: "+12025550100" }));
    expect(mocks.signUp).toHaveBeenNthCalledWith(2, expect.objectContaining({ phone: "+447400123456" }));

    mocks.signInWithPassword
      .mockResolvedValueOnce({ data: { user, session }, error: null })
      .mockResolvedValueOnce({ data: { user: { id: "other-customer-id" }, session }, error: null });
    await expect(loginCustomer(first)).resolves.toEqual({ signedIn: true });
    await expect(loginCustomer(second)).resolves.toEqual({ signedIn: true });
    expect(mocks.signInWithPassword).toHaveBeenNthCalledWith(1, { phone: "+12025550100", password: "TestPassword9" });
    expect(mocks.signInWithPassword).toHaveBeenNthCalledWith(2, { phone: "+447400123456", password: "AnotherPassword9" });
  });

  it("rejects hosted auto-confirmation and supports the explicit local development mode", async () => {
    mocks.signUp.mockResolvedValue({ data: { user, session }, error: null });
    await expect(registerCustomer(registrationForm())).resolves.toMatchObject({ message: expect.any(String) });
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(mocks.setSession).not.toHaveBeenCalled();

    mocks.canUseSignupSession.mockReturnValue(true);
    mocks.setSession.mockResolvedValue({ data: { session, user }, error: null });
    await expect(registerCustomer(registrationForm())).resolves.toEqual({ signedIn: true });
  });

  it("signs in with the same normalized phone and the original password", async () => {
    mocks.signInWithPassword.mockResolvedValue({ data: { user, session }, error: null });
    await expect(loginCustomer(registrationForm())).resolves.toEqual({ signedIn: true });
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({ phone: "+12025550100", password: "TestPassword9" });
  });

  it("offers verification for an unconfirmed login and returns a generic credential error for wrong passwords", async () => {
    mocks.signInWithPassword.mockResolvedValueOnce({ error: { code: "phone_not_confirmed" } });
    await expect(loginCustomer(registrationForm())).resolves.toEqual({ phone: "+12025550100", codeRequested: false });
    mocks.signInWithPassword.mockResolvedValueOnce({ error: { code: "invalid_credentials" } });
    await expect(loginCustomer(registrationForm())).resolves.toEqual({ message: "Incorrect mobile number or password." });
  });

  it("validates OTP and requires a real session after verification", async () => {
    await expect(verifyCustomerPhone(otpForm("123"))).resolves.toMatchObject({ message: expect.any(String) });
    expect(mocks.verifyOtp).not.toHaveBeenCalled();
    mocks.verifyOtp.mockResolvedValueOnce({ error: { code: "otp_expired" } });
    await expect(verifyCustomerPhone(otpForm())).resolves.toMatchObject({ message: expect.stringContaining("expired") });
    mocks.verifyOtp.mockResolvedValueOnce({ data: { user, session: null }, error: null });
    await expect(verifyCustomerPhone(otpForm())).resolves.toMatchObject({ message: expect.stringContaining("did not establish") });
    mocks.verifyOtp.mockResolvedValueOnce({ data: { user, session }, error: null });
    await expect(verifyCustomerPhone(otpForm())).resolves.toMatchObject({ message: expect.stringContaining("could not be verified") });
    expect(mocks.setSession).not.toHaveBeenCalled();
    const verified = { ...user, phone: "12025550100", phone_confirmed_at: "2027-01-01T00:00:00Z" };
    mocks.verifyOtp.mockResolvedValueOnce({ data: { user: verified, session }, error: null });
    mocks.setSession.mockResolvedValueOnce({ data: { user: verified, session }, error: null });
    await expect(verifyCustomerPhone(otpForm())).resolves.toEqual({ signedIn: true });
    expect(mocks.verifyOtp).toHaveBeenCalledWith({ phone: "+12025550100", token: "001234", type: "sms" });
  });

  it("resends without creating an account and handles Supabase rate limits", async () => {
    mocks.resend.mockResolvedValueOnce({ error: null });
    await expect(resendCustomerCode(otpForm())).resolves.toEqual({ message: "" });
    expect(mocks.resend).toHaveBeenCalledWith({ phone: "+12025550100", type: "sms" });
    expect(mocks.signUp).not.toHaveBeenCalled();
    mocks.resend.mockResolvedValueOnce({ error: { status: 429, code: "over_sms_send_rate_limit" } });
    await expect(resendCustomerCode(otpForm())).resolves.toMatchObject({ message: expect.stringContaining("wait") });
  });
});
